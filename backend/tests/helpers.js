import { __test__ } from "../services/geminiService.js";

export const FAKE_KEY = "AIzaSyFAKE_TEST_KEY_1234567890abcdefgh";
const GEMINI_HOST = "generativelanguage.googleapis.com";

export const geminiOk = (text) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: "STOP" }] }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

export const geminiError = (status, reason, message = "error", { details = [], headers = {} } = {}) =>
  new Response(JSON.stringify({ error: { code: status, status: reason, message, details } }), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });

export const dailyQuota429 = () =>
  geminiError(429, "RESOURCE_EXHAUSTED", "quota", {
    details: [{ "@type": "type.googleapis.com/google.rpc.QuotaFailure", violations: [{ quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier", quotaValue: "20" }] }],
  });

/**
 * Replaces global fetch. `script` is a list of responders, one per Gemini call
 * (a Response, or a function(signal) returning/throwing). Non-Gemini URLs
 * (e.g. the test's own HTTP client) pass through to the real fetch.
 */
export const installFetchMock = (script) => {
  const realFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    if (!String(url).includes(GEMINI_HOST)) return realFetch(url, opts);
    const model = /models\/([^:]+):/.exec(String(url))?.[1];
    calls.push({ url: String(url), model, headers: opts.headers, body: opts.body });
    const step = script[Math.min(calls.length - 1, script.length - 1)];
    return typeof step === "function" ? step(opts.signal) : step.clone();
  };
  return { calls, restore: () => { globalThis.fetch = realFetch; } };
};

export const setTestEnv = (extra = {}) => {
  Object.assign(process.env, {
    GEMINI_API_KEY: FAKE_KEY,
    GEMINI_MODEL: "model-a",
    GEMINI_FALLBACK_MODELS: "model-b",
    GEMINI_MAX_RETRIES: "2",
    GEMINI_RETRY_BASE_MS: "10",
    GEMINI_RETRY_MAX_DELAY_MS: "8000",
    GEMINI_REQUEST_TIMEOUT_MS: "25000",
    GEMINI_TOTAL_TIMEOUT_MS: "40000",
    ...extra,
  });
  __test__.resetCache();
  const sleeps = [];
  __test__.setSleep(async (ms) => { sleeps.push(ms); });
  __test__.setRandom(() => 0.5);
  return { sleeps };
};

/** Silences + captures console output so tests are quiet and can assert on logs. */
export const captureConsole = () => {
  const lines = [];
  const orig = { log: console.log, warn: console.warn, error: console.error };
  for (const k of Object.keys(orig)) console[k] = (...a) => lines.push(a.join(" "));
  return { lines, restore: () => Object.assign(console, orig) };
};
