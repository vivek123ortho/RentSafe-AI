// Uses Node's built-in global fetch — no new dependency required, consistent
// with the approach used for Nominatim/Overpass in Phase 4.

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

// ---------------------------------------------------------------------------
// MODEL SELECTION
// ---------------------------------------------------------------------------
// Default chain, checked against Google's docs (release notes + models page):
//   gemini-3.6-flash       GA since Jul 21, 2026
//   gemini-3.5-flash-lite  GA since Jul 21, 2026 (cheaper / separate capacity)
//
// Deliberately NOT in the defaults:
//   gemini-flash-latest  - alias that Google hot-swaps between releases; Google
//                          does not recommend it for production.
//   gemini-3.5-flash     - deprecated Oct 8, 2026 and auto-routed to
//                          gemini-3.6-flash, so as a fallback it is the same
//                          model (same overloaded capacity) under another name.
//   gemini-2.5-flash(-lite) - Google's docs conflict on whether they are still
//                          served (deprecation page lists 2026 shutdown dates).
//
// Whether a model is usable by YOUR API project can only be known by asking
// Google. Run `npm run check:gemini-models` to list what your key can call.
//
// Environment variables (all optional):
//   GEMINI_MODEL            primary model (replaces the first default)
//   GEMINI_FALLBACK_MODELS  comma-separated fallbacks, in order (replaces the
//                           default fallbacks)
const DEFAULT_MODELS = ["gemini-3.6-flash", "gemini-3.5-flash-lite"];

// Model IDs end up inside a URL path, so only accept plain model-id characters.
const MODEL_ID_PATTERN = /^[a-z0-9][a-z0-9._-]*$/i;

const parseModelList = (value) =>
  String(value || "")
    .split(",")
    .map((m) => m.trim().replace(/^models\//, "")) // ListModels returns "models/<id>"
    .filter(Boolean);

const buildCandidateModels = () => {
  const primary = parseModelList(process.env.GEMINI_MODEL)[0] || DEFAULT_MODELS[0];
  const fallbacks = process.env.GEMINI_FALLBACK_MODELS?.trim()
    ? parseModelList(process.env.GEMINI_FALLBACK_MODELS)
    : DEFAULT_MODELS.slice(1);

  const unique = [];
  for (const m of [primary, ...fallbacks]) {
    if (!MODEL_ID_PATTERN.test(m)) {
      console.warn(`[Gemini] Ignoring invalid model id in configuration: "${m}"`);
      continue;
    }
    if (!unique.includes(m)) unique.push(m);
  }
  return unique;
};

// ---------------------------------------------------------------------------
// RETRY / TIMEOUT CONFIGURATION (read on every call so it can be changed
// without code edits, and so tests can override it)
// ---------------------------------------------------------------------------
//   GEMINI_MAX_RETRIES          retries per model after the first try (default 2, max 5)
//   GEMINI_RETRY_BASE_MS        first backoff delay (default 500)
//   GEMINI_RETRY_MAX_DELAY_MS   longest single wait we accept (default 8000). Also
//                               the cap for honoring a server "retry after" hint.
//   GEMINI_REQUEST_TIMEOUT_MS   limit for ONE attempt (default 25000)
//   GEMINI_TOTAL_TIMEOUT_MS     limit for the WHOLE call incl. retries + fallbacks (default 40000)
const intEnv = (name, fallback, min, max) => {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

const getConfig = () => ({
  maxRetries: intEnv("GEMINI_MAX_RETRIES", 2, 0, 5),
  baseDelayMs: intEnv("GEMINI_RETRY_BASE_MS", 500, 0, 10000),
  maxDelayMs: intEnv("GEMINI_RETRY_MAX_DELAY_MS", 8000, 0, 60000),
  attemptTimeoutMs: intEnv("GEMINI_REQUEST_TIMEOUT_MS", 25000, 1, 120000),
  totalTimeoutMs: intEnv("GEMINI_TOTAL_TIMEOUT_MS", 40000, 1, 180000),
});

// Don't start a retry if less than this is left in the total time budget.
const MIN_USEFUL_ATTEMPT_MS = 1000;

// A model that returned 404 is skipped for this long (a 404 is not going to
// fix itself in seconds, so don't pay for it on every request).
const UNAVAILABLE_MODEL_TTL_MS = 15 * 60 * 1000;
const unavailableUntil = new Map();

// Injectable for tests (so they don't really sleep / need real randomness).
let sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let random = Math.random;

// ---------------------------------------------------------------------------
// ERRORS
// ---------------------------------------------------------------------------
// One error type for everything that can go wrong talking to Gemini.
//   aiCode      stable machine-readable code (sent to the frontend as errorCode)
//   message     SAFE text, fine to show a user — never contains Google's raw body
//   httpStatus  what OUR API should answer with
//   retryable   worth trying again on the same model
//   skipModel   this model won't work, but another one might
//   fatal       switching model / retrying won't help (bad request, bad key...)
//   logDetail   extra diagnostic text for backend logs ONLY
export class GeminiError extends Error {
  constructor(aiCode, message, opts = {}) {
    super(message);
    this.name = "GeminiError";
    this.aiCode = aiCode;
    this.httpStatus = opts.httpStatus ?? 503;
    this.upstreamStatus = opts.upstreamStatus ?? null;
    this.retryable = Boolean(opts.retryable);
    this.skipModel = Boolean(opts.skipModel);
    this.fatal = Boolean(opts.fatal);
    this.retryAfterMs = opts.retryAfterMs ?? null;
    this.model = opts.model ?? null;
    this.logDetail = opts.logDetail ?? null;
  }
}

const PUBLIC_MESSAGES = {
  AI_NOT_CONFIGURED: "AI features are not configured on the server.",
  AI_UNAVAILABLE: "The AI service is busy right now. Please try again in a moment.",
  AI_MODEL_UNAVAILABLE: "No AI model is currently available. Please try again later.",
  AI_RATE_LIMITED: "The AI service is receiving too many requests. Please try again shortly.",
  AI_QUOTA_EXHAUSTED: "The AI usage limit has been reached for now. Please try again later.",
  AI_TIMEOUT: "The AI service took too long to respond. Please try again.",
  AI_AUTH: "The AI service rejected the server's credentials. Please contact support.",
  AI_BAD_REQUEST: "The AI service could not process this request.",
  AI_BLOCKED: "The AI could not process this content.",
  AI_INVALID_RESPONSE: "The AI returned an unusable response. Please try again.",
};

/** Turns any error into { status, code, message, retryAfterSeconds } for the HTTP layer. */
export const toClientError = (err) => {
  if (err instanceof GeminiError) {
    return {
      status: err.httpStatus,
      code: err.aiCode,
      message: err.message,
      retryAfterSeconds: err.retryAfterMs ? Math.ceil(err.retryAfterMs / 1000) : null,
    };
  }
  // Not one of ours: a real bug. Don't leak its message to the client.
  return { status: 500, code: "AI_INTERNAL_ERROR", message: "Unexpected error while using the AI service.", retryAfterSeconds: null };
};

// ---------------------------------------------------------------------------
// LOGGING (never logs the API key or the request/response content)
// ---------------------------------------------------------------------------
const sanitizeForLog = (text, apiKey) => {
  let out = String(text ?? "")
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "***REDACTED***")
    .replace(/key=[^&\s"]+/gi, "key=***REDACTED***")
    .replace(/\s+/g, " ")
    .trim();
  if (apiKey) out = out.split(apiKey).join("***REDACTED***");
  return out.slice(0, 200);
};

// ---------------------------------------------------------------------------
// PARSING GOOGLE ERROR RESPONSES
// ---------------------------------------------------------------------------
const parseGoogleError = (bodyText) => {
  try {
    const e = JSON.parse(bodyText)?.error ?? {};
    return { reason: e.status, message: e.message, details: Array.isArray(e.details) ? e.details : [] };
  } catch {
    return { reason: undefined, message: bodyText, details: [] };
  }
};

/** "34s" / "0.5s" -> ms. Returns null if not in that format. */
const parseDurationMs = (value) => {
  const m = /^(\d+(?:\.\d+)?)s$/.exec(String(value ?? "").trim());
  return m ? Math.round(Number(m[1]) * 1000) : null;
};

/** Reads Retry-After (seconds or HTTP date) from headers, else RetryInfo from the error body. */
const getRetryAfterMs = (headers, details) => {
  const header = headers?.get?.("retry-after");
  if (header) {
    const secs = Number(header);
    if (Number.isFinite(secs) && secs >= 0) return Math.round(secs * 1000);
    const date = Date.parse(header);
    if (!Number.isNaN(date)) return Math.max(0, date - Date.now());
  }
  const info = details.find((d) => String(d?.["@type"] || "").endsWith("RetryInfo"));
  return info ? parseDurationMs(info.retryDelay) : null;
};

/**
 * A 429 can mean "slow down for a few seconds" (retry is fine) or "your daily
 * quota is gone" (retrying is pointless). Google puts the answer in the
 * QuotaFailure details (quotaId like "...PerDay..." vs "...PerMinute...").
 * NOTE: this relies on Google's standard google.rpc error-detail format; confirm
 * against a real 429 in your logs (see the verification steps in the write-up).
 */
const classify429 = (parsed) => {
  const violations = parsed.details
    .filter((d) => String(d?.["@type"] || "").endsWith("QuotaFailure"))
    .flatMap((d) => (Array.isArray(d.violations) ? d.violations : []));

  const ids = violations.map((v) => `${v?.quotaId || ""} ${v?.quotaMetric || ""}`).join(" ");
  const limitIsZero = violations.some((v) => String(v?.quotaValue) === "0");
  const mentionsDaily = /per ?day|daily/i.test(ids) || (!violations.length && /per ?day|daily/i.test(parsed.message || ""));

  return limitIsZero || mentionsDaily ? "quota_exhausted" : "rate_limited";
};

/** Maps a failed HTTP response onto a GeminiError with the right retry behaviour. */
const buildHttpError = (model, status, headers, bodyText, apiKey) => {
  const parsed = parseGoogleError(bodyText);
  const logDetail = `reason=${parsed.reason || "?"} msg="${sanitizeForLog(parsed.message, apiKey)}"`;
  const base = { model, upstreamStatus: status, logDetail };

  if (status === 404) {
    return new GeminiError("AI_MODEL_UNAVAILABLE", PUBLIC_MESSAGES.AI_MODEL_UNAVAILABLE, { ...base, httpStatus: 503, skipModel: true });
  }
  if (status === 401 || status === 403) {
    return new GeminiError("AI_AUTH", PUBLIC_MESSAGES.AI_AUTH, { ...base, httpStatus: 502, fatal: true });
  }
  if (status === 429) {
    const retryAfterMs = getRetryAfterMs(headers, parsed.details);
    if (classify429(parsed) === "quota_exhausted") {
      // Quotas are tracked per model, so another model may still have room.
      return new GeminiError("AI_QUOTA_EXHAUSTED", PUBLIC_MESSAGES.AI_QUOTA_EXHAUSTED, { ...base, httpStatus: 503, skipModel: true, retryAfterMs });
    }
    return new GeminiError("AI_RATE_LIMITED", PUBLIC_MESSAGES.AI_RATE_LIMITED, { ...base, httpStatus: 503, retryable: true, retryAfterMs });
  }
  if (status === 408 || status >= 500) {
    return new GeminiError("AI_UNAVAILABLE", PUBLIC_MESSAGES.AI_UNAVAILABLE, {
      ...base,
      httpStatus: 503,
      retryable: true,
      retryAfterMs: getRetryAfterMs(headers, parsed.details),
    });
  }
  // 400 and any other 4xx: our request is the problem; retrying or switching model won't fix it.
  return new GeminiError("AI_BAD_REQUEST", PUBLIC_MESSAGES.AI_BAD_REQUEST, { ...base, httpStatus: 502, fatal: true });
};

// ---------------------------------------------------------------------------
// ONE ATTEMPT AGAINST ONE MODEL
// ---------------------------------------------------------------------------
const callModel = async (model, requestBody, apiKey, timeoutMs, attemptLabel) => {
  const url = `${GEMINI_API_BASE}/${model}:generateContent`;
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  console.log(`[Gemini] → model="${model}" attempt=${attemptLabel}`);

  try {
    let response;
    try {
      response = await fetch(url, {
        method: "POST",
        // Key goes in a header (not the URL) so it can never show up in a logged URL.
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });
    } catch (err) {
      const elapsed = Date.now() - startedAt;
      if (controller.signal.aborted) {
        console.warn(`[Gemini] ✗ model="${model}" attempt=${attemptLabel} timeout after ${elapsed}ms`);
        throw new GeminiError("AI_TIMEOUT", PUBLIC_MESSAGES.AI_TIMEOUT, { model, httpStatus: 504, retryable: true });
      }
      console.warn(`[Gemini] ✗ model="${model}" attempt=${attemptLabel} network error after ${elapsed}ms: ${sanitizeForLog(err?.message, apiKey)}`);
      throw new GeminiError("AI_UNAVAILABLE", PUBLIC_MESSAGES.AI_UNAVAILABLE, { model, httpStatus: 503, retryable: true });
    }

    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      const error = buildHttpError(model, response.status, response.headers, bodyText, apiKey);
      console.warn(
        `[Gemini] ✗ model="${model}" attempt=${attemptLabel} status=${response.status} time=${Date.now() - startedAt}ms ${error.logDetail}`
      );
      throw error;
    }

    try {
      const data = await response.json();
      console.log(`[Gemini] ✓ model="${model}" attempt=${attemptLabel} status=200 time=${Date.now() - startedAt}ms`);
      return data;
    } catch (err) {
      if (controller.signal.aborted) {
        throw new GeminiError("AI_TIMEOUT", PUBLIC_MESSAGES.AI_TIMEOUT, { model, httpStatus: 504, retryable: true });
      }
      console.warn(`[Gemini] ✗ model="${model}" attempt=${attemptLabel} unreadable 200 body`);
      throw new GeminiError("AI_INVALID_RESPONSE", PUBLIC_MESSAGES.AI_INVALID_RESPONSE, { model, httpStatus: 502, retryable: true });
    }
  } finally {
    clearTimeout(timer);
  }
};

// ---------------------------------------------------------------------------
// RETRY + FALLBACK LOOP
// ---------------------------------------------------------------------------
/** Equal-jitter exponential backoff: half fixed, half random, doubling per attempt. */
const backoffDelayMs = (attempt, cfg) => {
  const ceiling = Math.min(cfg.maxDelayMs, cfg.baseDelayMs * 2 ** (attempt - 1));
  return Math.floor(ceiling / 2 + random() * (ceiling / 2));
};

/**
 * Chooses how long to wait before the next try, or null if we should NOT wait
 * (the server asked for longer than we accept -> go to the next model instead).
 */
const chooseWaitMs = (error, attempt, cfg) => {
  if (error.retryAfterMs != null) {
    if (error.retryAfterMs > cfg.maxDelayMs) return null;
    return error.retryAfterMs + Math.floor(random() * 250); // small jitter on top of the server's hint
  }
  return backoffDelayMs(attempt, cfg);
};

const orderModels = () => {
  const all = buildCandidateModels();
  const now = Date.now();
  const usable = all.filter((m) => (unavailableUntil.get(m) ?? 0) <= now);
  // If every model is "known unavailable", try them all anyway rather than fail without trying.
  return usable.length ? usable : all;
};

/**
 * Sends `requestBody` to the first model; retries transient failures with
 * backoff (bounded), moves to the next model when one is unavailable / out of
 * quota / still failing, and stops for errors that retrying can't fix.
 * `parseResponse(data)` turns Gemini's response into the final value and may
 * throw a GeminiError (e.g. invalid JSON) — which counts as a failed attempt,
 * so a bad answer from one model can be retried / tried on another.
 *
 * All retrying lives HERE. Controllers must not retry again.
 */
const generateWithFallback = async (requestBody, parseResponse = (data) => data) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key") {
    console.error("[Gemini] GEMINI_API_KEY is missing or still the placeholder value");
    throw new GeminiError("AI_NOT_CONFIGURED", PUBLIC_MESSAGES.AI_NOT_CONFIGURED, { httpStatus: 503, fatal: true });
  }

  const cfg = getConfig();
  const models = orderModels();
  const maxAttempts = cfg.maxRetries + 1;
  const deadline = Date.now() + cfg.totalTimeoutMs;

  let lastError = null; // most recent failure that wasn't a plain 404
  const tried = [];

  const outOfTime = () =>
    new GeminiError("AI_TIMEOUT", PUBLIC_MESSAGES.AI_TIMEOUT, { httpStatus: 504, logDetail: `total budget ${cfg.totalTimeoutMs}ms used up` });

  for (const model of models) {
    tried.push(model);

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) throw outOfTime();

      try {
        const data = await callModel(model, requestBody, apiKey, Math.min(cfg.attemptTimeoutMs, remaining), `${attempt}/${maxAttempts}`);
        return parseResponse(data);
      } catch (err) {
        if (!(err instanceof GeminiError)) throw err; // a bug in our own code — don't hide it
        err.model = err.model || model;

        if (err.aiCode !== "AI_MODEL_UNAVAILABLE") lastError = err;
        if (err.fatal) throw err; // bad request / bad key / blocked / not configured

        if (err.skipModel) {
          if (err.aiCode === "AI_MODEL_UNAVAILABLE") unavailableUntil.set(model, Date.now() + UNAVAILABLE_MODEL_TTL_MS);
          console.warn(`[Gemini] model="${model}" ${err.aiCode} — trying next model`);
          break;
        }

        // Retryable on the same model?
        if (attempt >= maxAttempts) break;
        const waitMs = chooseWaitMs(err, attempt, cfg);
        if (waitMs === null || waitMs >= deadline - Date.now() - MIN_USEFUL_ATTEMPT_MS) {
          console.warn(`[Gemini] model="${model}" not retrying (wait too long for budget) — trying next model`);
          break;
        }
        console.warn(`[Gemini] model="${model}" ${err.aiCode} — retrying in ${waitMs}ms`);
        await sleep(waitMs);
      }
    }
  }

  console.error(`[Gemini] All models failed. Tried: ${tried.join(", ")}. Last: ${lastError ? `${lastError.aiCode} (${lastError.logDetail || lastError.upstreamStatus || "n/a"})` : "every model returned 404"}`);

  if (!lastError) {
    // Every candidate returned 404 — usually a bad/retired model id in config.
    throw new GeminiError("AI_MODEL_UNAVAILABLE", PUBLIC_MESSAGES.AI_MODEL_UNAVAILABLE, {
      httpStatus: 503,
      logDetail: `none of [${tried.join(", ")}] exist for this API key — check GEMINI_MODEL / GEMINI_FALLBACK_MODELS`,
    });
  }
  throw lastError;
};

// ---------------------------------------------------------------------------
// RESPONSE EXTRACTION
// ---------------------------------------------------------------------------
/**
 * Strips markdown code fences (```json ... ```) that Gemini sometimes wraps
 * around JSON output despite being asked for raw JSON, then parses it.
 */
const safeParseJSON = (text) => {
  const cleaned = text.replace(/```json\s*|```\s*/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
};

const extractText = (data) => {
  if (data?.promptFeedback?.blockReason) {
    throw new GeminiError("AI_BLOCKED", PUBLIC_MESSAGES.AI_BLOCKED, {
      httpStatus: 422,
      fatal: true,
      logDetail: `blockReason=${data.promptFeedback.blockReason}`,
    });
  }
  const candidate = data?.candidates?.[0];
  const parts = candidate?.content?.parts;
  const text = Array.isArray(parts)
    ? parts.filter((p) => typeof p?.text === "string" && !p.thought).map((p) => p.text).join("")
    : "";
  if (!text.trim()) {
    throw new GeminiError("AI_INVALID_RESPONSE", PUBLIC_MESSAGES.AI_INVALID_RESPONSE, {
      httpStatus: 502,
      retryable: true,
      logDetail: `empty text, finishReason=${candidate?.finishReason || "none"}`,
    });
  }
  return text;
};

/** Builds a parseResponse() that returns parsed + (optionally) validated JSON. */
const jsonExtractor = (validate) => (data) => {
  const text = extractText(data);
  const parsed = safeParseJSON(text);
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new GeminiError("AI_INVALID_RESPONSE", PUBLIC_MESSAGES.AI_INVALID_RESPONSE, {
      httpStatus: 502,
      retryable: true,
      logDetail: "model output was not a JSON object",
    });
  }
  if (!validate) return parsed;
  try {
    return validate(parsed);
  } catch (err) {
    // Log WHICH rule failed (field names only) — never the model/user content.
    throw new GeminiError("AI_INVALID_RESPONSE", PUBLIC_MESSAGES.AI_INVALID_RESPONSE, {
      httpStatus: 502,
      retryable: true,
      logDetail: `output failed validation: ${sanitizeForLog(err.message)}`,
    });
  }
};

// ---------------------------------------------------------------------------
// PUBLIC API (signatures unchanged, plus an optional { validate } for JSON)
// ---------------------------------------------------------------------------
/**
 * Low-level call to Gemini's generateContent endpoint, with retry + model
 * fallback. `parts` follows Gemini's multimodal content format — an array
 * of { text } and/or { inlineData: { mimeType, data } } (base64) objects.
 */
const generateContent = (parts, { jsonMode = false, validate } = {}) => {
  const body = {
    contents: [{ parts }],
    generationConfig: jsonMode ? { responseMimeType: "application/json" } : {},
  };
  return generateWithFallback(body, jsonMode ? jsonExtractor(validate) : extractText);
};

/** Plain text generation — used for chatbot replies and area guide answers. */
export const generateText = (prompt) => generateContent([{ text: prompt }]);

/**
 * Multi-turn chat generation — used by the chatbot to maintain conversation
 * context across messages. `messages` is an array of { role: "user"|"model", text }.
 *
 * IMPORTANT: do not pass a "prefilled model turn" as the first message (a
 * fake assistant-role reply inserted before any real user message, used as
 * a system-prompt trick) — Gemini's current release notes explicitly flag
 * this pattern as unsupported/broken on the 3.x model family. Any system
 * instructions should be folded into the text of a real "user" turn instead
 * (see aiController.js's chatbot handler for how this is done).
 */
export const generateChatReply = (messages) => {
  const contents = messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] }));
  return generateWithFallback({ contents, generationConfig: {} }, extractText);
};

/** JSON-structured generation — used for scam detection, price prediction, etc. */
export const generateJSON = (prompt, { validate } = {}) =>
  generateContent([{ text: prompt }], { jsonMode: true, validate });

/** JSON-structured generation with one or more images attached (vision). */
export const generateJSONWithImages = (prompt, images, { validate } = {}) => {
  const parts = [
    { text: prompt },
    ...images.map((img) => ({ inlineData: { mimeType: img.mimeType, data: img.base64 } })),
  ];
  return generateContent(parts, { jsonMode: true, validate });
};

// ---------------------------------------------------------------------------
// IMAGE DOWNLOAD HELPER (unchanged behaviour)
// ---------------------------------------------------------------------------
const fetchWithTimeout = async (url, options, timeoutMs = 15000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Downloads an image (e.g. a Cloudinary URL already stored on a Property)
 * and converts it to base64 for sending to Gemini's vision input.
 */
export const fetchImageAsBase64 = async (imageUrl) => {
  const response = await fetchWithTimeout(imageUrl, {}, 15000);
  if (!response.ok) {
    throw new Error(`Failed to download image for analysis (${response.status})`);
  }
  const contentType = response.headers.get("content-type") || "image/jpeg";
  const arrayBuffer = await response.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  return { base64, mimeType: contentType };
};

// Exported for tests only
export const __test__ = {
  resetCache: () => unavailableUntil.clear(),
  setSleep: (fn) => { sleep = fn; },
  setRandom: (fn) => { random = fn; },
  resetInjected: () => {
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    random = Math.random;
  },
  buildCandidateModels,
  parseDurationMs,
  getRetryAfterMs,
  classify429,
  parseGoogleError,
  DEFAULT_MODELS,
};
