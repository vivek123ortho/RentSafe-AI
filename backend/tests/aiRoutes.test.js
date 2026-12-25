import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import express from "express";
import aiRoutes from "../routes/aiRoutes.js";
import AIHistory from "../models/AIHistory.js";
import { notFound, errorHandler } from "../middleware/errorHandler.js";
import { __test__ } from "../services/geminiService.js";
import { FAKE_KEY, geminiOk, geminiError, dailyQuota429, installFetchMock, setTestEnv, captureConsole } from "./helpers.js";

let server, base, mock, con, historyRows;
const realCreate = AIHistory.create;

before(async () => {
  AIHistory.create = async (row) => { historyRows.push(row); }; // no database in tests
  const app = express();
  app.use(express.json());
  app.use("/api/ai", aiRoutes);
  app.use(notFound);
  app.use(errorHandler);
  server = http.createServer(app);
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { AIHistory.create = realCreate; server.close(); });
beforeEach(() => { historyRows = []; setTestEnv(); con = captureConsole(); });
afterEach(() => { mock?.restore(); con.restore(); __test__.resetInjected(); });

const post = async (path, body) => {
  const res = await fetch(`${base}/api/ai/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, headers: res.headers, json: await res.json() };
};

const scamBody = { rent: 15000, description: "2BHK near metro, deposit 2 months", area: "Andheri", city: "Mumbai" };
const priceBody = { city: "Mumbai", area: "Andheri", bhk: 2, listedRent: 40000 };
const goodScam = { scamProbability: 20, riskLevel: "Low", reasons: ["ok"], missingInformation: [], negotiationTips: [], recommendation: "Looks fine." };
const goodPrice = { marketRent: 38000, listedRent: 1, differencePercent: 5.2, verdict: "fair", reasoning: "Typical." };

test("scam detection success keeps the existing response format", async () => {
  mock = installFetchMock([geminiOk(JSON.stringify(goodScam))]);
  const r = await post("scam-detection", scamBody);
  assert.equal(r.status, 200);
  assert.equal(r.json.success, true);
  assert.equal(r.json.analysis.scamProbability, 20);
  assert.equal(historyRows[0].success, true);
});

test("price prediction success: verdict normalized, listedRent echoed from the request", async () => {
  mock = installFetchMock([geminiOk(JSON.stringify(goodPrice))]);
  const r = await post("price-prediction", priceBody);
  assert.equal(r.status, 200);
  assert.equal(r.json.analysis.verdict, "Fair");
  assert.equal(r.json.analysis.listedRent, 40000);
});

test("chatbot success", async () => {
  mock = installFetchMock([geminiOk("Hello!")]);
  const r = await post("chatbot", { message: "hi", history: [] });
  assert.equal(r.status, 200);
  assert.equal(r.json.reply, "Hello!");
});

test("503 then success is invisible to the client (single retry layer)", async () => {
  mock = installFetchMock([geminiError(503, "UNAVAILABLE", "high demand"), geminiOk(JSON.stringify(goodScam))]);
  const r = await post("scam-detection", scamBody);
  assert.equal(r.status, 200);
  assert.equal(mock.calls.length, 2); // not multiplied by the controller
});

test("all models overloaded -> 503, errorCode, safe message, NO fabricated analysis", async () => {
  mock = installFetchMock([geminiError(503, "UNAVAILABLE", "This model is currently experiencing high demand")]);
  const r = await post("scam-detection", scamBody);
  assert.equal(r.status, 503);
  assert.equal(r.json.success, false);
  assert.equal(r.json.errorCode, "AI_UNAVAILABLE");
  assert.equal(r.json.analysis, undefined);
  assert.ok(!JSON.stringify(r.json).includes("high demand"), "upstream text leaked to client");
  assert.equal(mock.calls.length, 6);
  assert.equal(historyRows[0].success, false);
});

test("429 daily quota -> 503 AI_QUOTA_EXHAUSTED", async () => {
  mock = installFetchMock([dailyQuota429()]);
  const r = await post("price-prediction", priceBody);
  assert.equal(r.status, 503);
  assert.equal(r.json.errorCode, "AI_QUOTA_EXHAUSTED");
});

test("429 with Retry-After surfaces a Retry-After header to the client", async () => {
  setTestEnv({ GEMINI_RETRY_MAX_DELAY_MS: "1000" }); // hint (30s) is longer than we will wait
  mock = installFetchMock([geminiError(429, "RESOURCE_EXHAUSTED", "rpm", { headers: { "retry-after": "30" } })]);
  const r = await post("chatbot", { message: "hi" });
  assert.equal(r.status, 503);
  assert.equal(r.headers.get("retry-after"), "30");
});

for (const s of [401, 403]) {
  test(`${s} from Google -> 502 AI_AUTH and no secrets/raw text in the response`, async () => {
    mock = installFetchMock([geminiError(s, "PERMISSION_DENIED", `bad key ${FAKE_KEY}`)]);
    const r = await post("scam-detection", scamBody);
    assert.equal(r.status, 502);
    assert.equal(r.json.errorCode, "AI_AUTH");
    assert.ok(!JSON.stringify(r.json).includes(FAKE_KEY));
    assert.equal(mock.calls.length, 1);
  });
}

test("invalid model IDs -> 503 AI_MODEL_UNAVAILABLE", async () => {
  mock = installFetchMock([geminiError(404, "NOT_FOUND")]);
  const r = await post("chatbot", { message: "hi" });
  assert.equal(r.status, 503);
  assert.equal(r.json.errorCode, "AI_MODEL_UNAVAILABLE");
});

test("model returns invalid JSON -> 502, nothing fabricated", async () => {
  mock = installFetchMock([geminiOk("Sorry, I cannot do that")]);
  const r = await post("scam-detection", scamBody);
  assert.equal(r.status, 502);
  assert.equal(r.json.errorCode, "AI_INVALID_RESPONSE");
  assert.equal(r.json.analysis, undefined);
});

test("valid JSON with the wrong shape (scamProbability 250) is rejected", async () => {
  mock = installFetchMock([geminiOk(JSON.stringify({ ...goodScam, scamProbability: 250 }))]);
  const r = await post("scam-detection", scamBody);
  assert.equal(r.status, 502);
});

test("price result missing marketRent is rejected, not guessed", async () => {
  mock = installFetchMock([geminiOk(JSON.stringify({ verdict: "Fair", differencePercent: 0 }))]);
  const r = await post("price-prediction", priceBody);
  assert.equal(r.status, 502);
  assert.equal(r.json.analysis, undefined);
});

test("timeout -> 504 AI_TIMEOUT", async () => {
  setTestEnv({ GEMINI_REQUEST_TIMEOUT_MS: "30", GEMINI_TOTAL_TIMEOUT_MS: "120", GEMINI_MAX_RETRIES: "0" });
  const hang = (signal) => new Promise((_, rej) => signal.addEventListener("abort", () => rej(Object.assign(new Error("a"), { name: "AbortError" }))));
  mock = installFetchMock([hang]);
  const r = await post("chatbot", { message: "hi" });
  assert.equal(r.status, 504);
  assert.equal(r.json.errorCode, "AI_TIMEOUT");
});

test("request validation (400) still happens before any Gemini call", async () => {
  mock = installFetchMock([geminiOk("x")]);
  const r = await post("scam-detection", { rent: 1 });
  assert.equal(r.status, 400);
  assert.equal(mock.calls.length, 0);
});
