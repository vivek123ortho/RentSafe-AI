import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { generateJSON, generateText, generateChatReply, GeminiError, __test__ } from "../services/geminiService.js";
import { FAKE_KEY, geminiOk, geminiError, dailyQuota429, installFetchMock, setTestEnv, captureConsole } from "./helpers.js";

let mock, con, env;
beforeEach(() => { env = setTestEnv(); con = captureConsole(); });
afterEach(() => { mock?.restore(); con.restore(); __test__.resetInjected(); });

const rejects = async (promise, aiCode) => {
  const err = await promise.then(() => null, (e) => e);
  assert.ok(err instanceof GeminiError, `expected GeminiError, got ${err}`);
  assert.equal(err.aiCode, aiCode);
  return err;
};

test("successful request returns parsed JSON in one call", async () => {
  mock = installFetchMock([geminiOk('{"a":1}')]);
  assert.deepEqual(await generateJSON("p"), { a: 1 });
  assert.equal(mock.calls.length, 1);
  assert.equal(mock.calls[0].model, "model-a");
});

test("API key is sent in a header, never in the URL or logs", async () => {
  mock = installFetchMock([geminiError(503, "UNAVAILABLE", `overloaded key=${FAKE_KEY}`), geminiOk('{"a":1}')]);
  await generateJSON("p");
  assert.ok(!mock.calls[0].url.includes(FAKE_KEY));
  assert.equal(mock.calls[0].headers["x-goog-api-key"], FAKE_KEY);
  assert.ok(!con.lines.join("\n").includes(FAKE_KEY), "key leaked into logs");
});

test("503 then success: retried on the same model with a backoff wait", async () => {
  mock = installFetchMock([geminiError(503, "UNAVAILABLE", "high demand"), geminiOk("hello")]);
  assert.equal(await generateText("p"), "hello");
  assert.deepEqual(mock.calls.map((c) => c.model), ["model-a", "model-a"]);
  assert.equal(env.sleeps.length, 1);
  assert.ok(env.sleeps[0] > 0);
});

test("backoff grows exponentially and is capped (jitter fixed at 0.5 here)", async () => {
  setTestEnv({ GEMINI_RETRY_BASE_MS: "100", GEMINI_RETRY_MAX_DELAY_MS: "150", GEMINI_FALLBACK_MODELS: "model-a" });
  mock = installFetchMock([geminiError(503, "UNAVAILABLE")]);
  const sleeps = [];
  __test__.setSleep(async (ms) => { sleeps.push(ms); });
  await rejects(generateText("p"), "AI_UNAVAILABLE");
  // attempt1 ceiling 100 -> 75 ; attempt2 ceiling min(150,200)=150 -> 112
  assert.deepEqual(sleeps, [75, 112]);
});

test("all retries failing: bounded attempts, clear error, no fabricated data", async () => {
  mock = installFetchMock([geminiError(503, "UNAVAILABLE")]);
  const err = await rejects(generateJSON("p"), "AI_UNAVAILABLE");
  assert.equal(err.httpStatus, 503);
  // 2 models x (1 try + 2 retries) = 6, then it stops
  assert.equal(mock.calls.length, 6);
  assert.ok(!/high demand|UNAVAILABLE/.test(err.message), "raw upstream text must not reach the message");
});

test("persistent 503 on primary falls back to the alternative model", async () => {
  mock = installFetchMock([geminiError(503, "UNAVAILABLE"), geminiError(503, "UNAVAILABLE"), geminiError(503, "UNAVAILABLE"), geminiOk('{"ok":true}')]);
  assert.deepEqual(await generateJSON("p"), { ok: true });
  assert.deepEqual(mock.calls.map((c) => c.model), ["model-a", "model-a", "model-a", "model-b"]);
});

test("404 on primary skips straight to fallback without retrying, and remembers it", async () => {
  mock = installFetchMock([geminiError(404, "NOT_FOUND"), geminiOk("hi"), geminiOk("hi")]);
  await generateText("p");
  assert.deepEqual(mock.calls.map((c) => c.model), ["model-a", "model-b"]);
  await generateText("p"); // model-a is now skipped for a while
  assert.equal(mock.calls[2].model, "model-b");
});

test("invalid model IDs (every model 404) -> AI_MODEL_UNAVAILABLE, one call each", async () => {
  mock = installFetchMock([geminiError(404, "NOT_FOUND")]);
  const err = await rejects(generateText("p"), "AI_MODEL_UNAVAILABLE");
  assert.equal(mock.calls.length, 2);
  assert.match(err.logDetail, /GEMINI_MODEL/);
});

test("malformed model IDs in config are ignored, not put in a URL", () => {
  setTestEnv({ GEMINI_MODEL: "../../evil", GEMINI_FALLBACK_MODELS: "good-model, models/other-model" });
  assert.deepEqual(__test__.buildCandidateModels(), ["good-model", "other-model"].slice(0, 2));
});

test("429 daily quota: not retried on that model; next model is tried", async () => {
  mock = installFetchMock([dailyQuota429(), geminiOk("ok")]);
  assert.equal(await generateText("p"), "ok");
  assert.deepEqual(mock.calls.map((c) => c.model), ["model-a", "model-b"]);
  assert.equal(env.sleeps.length, 0);
});

test("429 daily quota on every model -> AI_QUOTA_EXHAUSTED after exactly one call each", async () => {
  mock = installFetchMock([dailyQuota429()]);
  const err = await rejects(generateText("p"), "AI_QUOTA_EXHAUSTED");
  assert.equal(mock.calls.length, 2);
  assert.equal(err.httpStatus, 503);
});

test("429 with limit 0 is treated as non-recoverable", () => {
  const parsed = __test__.parseGoogleError(JSON.stringify({ error: { details: [{ "@type": "x.QuotaFailure", violations: [{ quotaId: "x", quotaValue: "0" }] }] } }));
  assert.equal(__test__.classify429(parsed), "quota_exhausted");
});

test("429 per-minute with Retry-After header: waits what the server asked", async () => {
  mock = installFetchMock([geminiError(429, "RESOURCE_EXHAUSTED", "rpm", { headers: { "retry-after": "2" } }), geminiOk("ok")]);
  await generateText("p");
  assert.equal(env.sleeps.length, 1);
  assert.ok(env.sleeps[0] >= 2000 && env.sleeps[0] < 2250, `slept ${env.sleeps[0]}`);
  assert.equal(mock.calls[1].model, "model-a");
});

test("429 RetryInfo in body is honored; too-long hint moves to next model instead of waiting", async () => {
  const withDelay = (d) => geminiError(429, "RESOURCE_EXHAUSTED", "rpm", { details: [{ "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: d }] });
  mock = installFetchMock([withDelay("3s"), geminiOk("ok")]);
  await generateText("p");
  assert.ok(env.sleeps[0] >= 3000);
  mock.restore();

  mock = installFetchMock([withDelay("300s"), geminiOk("ok")]);
  const before = env.sleeps.length;
  await generateText("p");
  assert.equal(env.sleeps.length, before, "must not sleep for 300s");
  assert.equal(mock.calls[1].model, "model-b");
});

test("Retry-After / RetryInfo parsing helpers", () => {
  assert.equal(__test__.parseDurationMs("34s"), 34000);
  assert.equal(__test__.parseDurationMs("0.5s"), 500);
  assert.equal(__test__.parseDurationMs("soon"), null);
  const h = new Headers({ "retry-after": new Date(Date.now() + 5000).toUTCString() });
  const ms = __test__.getRetryAfterMs(h, []);
  assert.ok(ms > 3000 && ms <= 5000);
});

for (const status of [401, 403]) {
  test(`${status} auth failure: one call, no retry, no fallback, AI_AUTH/502`, async () => {
    mock = installFetchMock([geminiError(status, "PERMISSION_DENIED", "bad key")]);
    const err = await rejects(generateText("p"), "AI_AUTH");
    assert.equal(mock.calls.length, 1);
    assert.equal(err.httpStatus, 502);
  });
}

test("400 bad request: one call, no retry, no fallback", async () => {
  mock = installFetchMock([geminiError(400, "INVALID_ARGUMENT", "bad payload")]);
  const err = await rejects(generateChatReply([{ role: "user", text: "x" }]), "AI_BAD_REQUEST");
  assert.equal(mock.calls.length, 1);
  assert.equal(err.httpStatus, 502);
});

test("invalid JSON from the model: retried, then AI_INVALID_RESPONSE (502)", async () => {
  mock = installFetchMock([geminiOk("this is not json")]);
  const err = await rejects(generateJSON("p"), "AI_INVALID_RESPONSE");
  assert.equal(err.httpStatus, 502);
  assert.equal(mock.calls.length, 6);
});

test("invalid JSON then valid JSON on retry succeeds", async () => {
  mock = installFetchMock([geminiOk("nope"), geminiOk('```json\n{"a":2}\n```')]);
  assert.deepEqual(await generateJSON("p"), { a: 2 });
});

test("JSON that is an array / fails validation is rejected, not returned", async () => {
  mock = installFetchMock([geminiOk("[1,2]")]);
  await rejects(generateJSON("p"), "AI_INVALID_RESPONSE");
  mock.restore();
  mock = installFetchMock([geminiOk('{"x":1}')]);
  await rejects(generateJSON("p", { validate: () => { throw new Error("x must be missing"); } }), "AI_INVALID_RESPONSE");
});

test("safety block is fatal (no retries)", async () => {
  mock = installFetchMock([new Response(JSON.stringify({ promptFeedback: { blockReason: "SAFETY" } }), { status: 200 })]);
  await rejects(generateText("p"), "AI_BLOCKED");
  assert.equal(mock.calls.length, 1);
});

test("per-attempt timeout aborts a hung request and reports AI_TIMEOUT (504)", async () => {
  setTestEnv({ GEMINI_REQUEST_TIMEOUT_MS: "40", GEMINI_MAX_RETRIES: "0", GEMINI_FALLBACK_MODELS: "model-a" });
  const hang = (signal) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" }))));
  mock = installFetchMock([hang]);
  const started = Date.now();
  const err = await rejects(generateText("p"), "AI_TIMEOUT");
  assert.equal(err.httpStatus, 504);
  assert.ok(Date.now() - started < 1000);
});

test("total time budget caps the whole call even with retries and fallbacks", async () => {
  setTestEnv({ GEMINI_REQUEST_TIMEOUT_MS: "60", GEMINI_TOTAL_TIMEOUT_MS: "150", GEMINI_MAX_RETRIES: "5" });
  __test__.setSleep(async () => {});
  const hang = (signal) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" }))));
  mock = installFetchMock([hang]);
  const started = Date.now();
  await rejects(generateText("p"), "AI_TIMEOUT");
  const took = Date.now() - started;
  assert.ok(took < 600, `took ${took}ms`);
  assert.ok(mock.calls.length <= 4, `${mock.calls.length} calls`);
});

test("missing API key -> AI_NOT_CONFIGURED without calling Google", async () => {
  delete process.env.GEMINI_API_KEY;
  mock = installFetchMock([geminiOk("x")]);
  await rejects(generateText("p"), "AI_NOT_CONFIGURED");
  assert.equal(mock.calls.length, 0);
});
