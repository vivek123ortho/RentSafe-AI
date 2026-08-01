// Uses Node's built-in global fetch — no new dependency required, consistent
// with the approach used for Nominatim/Overpass in Phase 4.

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

// ---------------------------------------------------------------------------
// MODEL SELECTION — automatic fallback, no manual editing required
// ---------------------------------------------------------------------------
// Google's Gemini Developer API (Google AI Studio — NOT Vertex AI; this file
// intentionally never touches aiplatform.googleapis.com or GCP OAuth) retires
// and restricts model IDs over time. Gemini 2.0 Flash was shut down June 1,
// 2026; Gemini 2.5 Flash is now restricted to pre-existing projects only
// (new API keys get a 404 requesting it). Hardcoding one model name means
// the whole AI feature set breaks the day that name is retired.
//
// Instead, we try a list of candidates in order and automatically move to
// the next one on a 404 (meaning "this model doesn't exist / isn't
// available to this key"). Any other error (400/429/500/network) is a real
// problem that switching models wouldn't fix, so it's surfaced immediately
// instead of masking it by silently trying more models.
//
// If you want to pin a specific model, set GEMINI_MODEL in your .env — it
// will be tried FIRST, before falling back to this list. Otherwise, you
// should never need to manually edit a model name here.
const FALLBACK_MODELS = [
  "gemini-flash-latest", // Google's auto-updating alias — stays current across model generations
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
];

const buildCandidateModels = () => {
  const override = process.env.GEMINI_MODEL?.trim();
  if (!override) return FALLBACK_MODELS;
  return [override, ...FALLBACK_MODELS.filter((m) => m !== override)];
};

// Remembers whichever model last succeeded, so subsequent calls in this
// server process skip straight to it instead of re-running the whole
// fallback chain every single request. Invalidated automatically if that
// model later starts 404ing too (e.g. it gets retired mid-session).
let cachedWorkingModel = null;

const TIMEOUT_MS = 30000;

const fetchWithTimeout = async (url, options, timeoutMs = TIMEOUT_MS) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

/** Never log the real API key — only ever a redacted URL. */
const redactUrl = (url) => url.replace(/key=[^&]+/, "key=***REDACTED***");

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

/**
 * Single attempt against one specific model. Throws a structured error
 * object (not a plain Error) so the fallback loop can distinguish "model
 * not found" (404 — try the next one) from everything else (surface
 * immediately, since switching models won't fix a bad request or rate limit).
 */
const callModel = async (model, requestBody, apiKey) => {
  const url = `${GEMINI_API_BASE}/${model}:generateContent?key=${apiKey}`;
  const startedAt = Date.now();

  console.log(`[Gemini] → model="${model}" ${redactUrl(url)}`);

  let response;
  try {
    response = await fetchWithTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });
  } catch (err) {
    const elapsedMs = Date.now() - startedAt;
    console.warn(`[Gemini] ✗ model="${model}" network/timeout error after ${elapsedMs}ms: ${err.message}`);
    throw { isNetworkError: true, message: "AI service request timed out or failed to connect" };
  }

  const elapsedMs = Date.now() - startedAt;

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    console.warn(`[Gemini] ✗ model="${model}" status=${response.status} time=${elapsedMs}ms error=${errorBody.slice(0, 300)}`);
    throw { status: response.status, message: errorBody, isNetworkError: false };
  }

  const data = await response.json();
  console.log(`[Gemini] ✓ model="${model}" status=200 time=${elapsedMs}ms`);
  return data;
};

/**
 * Tries candidate models in order (cached-working-model first, if any),
 * falling back to the next candidate only on a 404. Returns the raw parsed
 * Gemini response body from whichever model succeeded.
 */
const generateWithFallback = async (requestBody) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key") {
    // Mirrors the graceful-degradation pattern used for Google OAuth in
    // Phase 1 — a clear, actionable error instead of a cryptic fetch failure.
    throw new Error("AI features are not configured — add a real GEMINI_API_KEY to backend/.env");
  }

  const baseCandidates = buildCandidateModels();
  const modelsToTry = cachedWorkingModel
    ? [cachedWorkingModel, ...baseCandidates.filter((m) => m !== cachedWorkingModel)]
    : baseCandidates;

  let lastError = null;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    try {
      const data = await callModel(model, requestBody, apiKey);
      if (cachedWorkingModel !== model) {
        console.log(`[Gemini] Selected model="${model}" for this and future requests (attempt ${i + 1}/${modelsToTry.length})`);
        cachedWorkingModel = model;
      }
      return data;
    } catch (err) {
      lastError = err;

      if (err.status === 404) {
        console.warn(`[Gemini] model="${model}" unavailable (404) — falling back to next candidate...`);
        if (cachedWorkingModel === model) cachedWorkingModel = null; // invalidate a stale cached model
        continue;
      }

      // Any non-404 failure (network error, 400, 429, 500) is a real
      // problem that trying a different model name won't fix.
      throw new Error(
        err.isNetworkError
          ? err.message
          : `AI service error (${err.status}): ${String(err.message).slice(0, 200)}`
      );
    }
  }

  // Every single candidate model 404'd
  throw new Error(
    `No available Gemini model found for this API key. Tried: ${modelsToTry.join(", ")}. ` +
      `Set GEMINI_MODEL in backend/.env to override, or check the current model list at ` +
      `https://ai.google.dev/gemini-api/docs/models. Last error: ${String(lastError?.message || "unknown").slice(0, 200)}`
  );
};

/**
 * Low-level call to Gemini's generateContent endpoint, with automatic model
 * fallback. `parts` follows Gemini's multimodal content format — an array
 * of { text } and/or { inlineData: { mimeType, data } } (base64) objects.
 */
const generateContent = async (parts, { jsonMode = false } = {}) => {
  const body = {
    contents: [{ parts }],
    generationConfig: jsonMode ? { responseMimeType: "application/json" } : {},
  };

  const data = await generateWithFallback(body);
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error("AI service returned an empty response");
  }

  return text;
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
export const generateChatReply = async (messages) => {
  const contents = messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] }));
  const data = await generateWithFallback({ contents, generationConfig: {} });
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("AI service returned an empty response");
  return text;
};

/** JSON-structured generation — used for scam detection, price prediction, etc. */
export const generateJSON = async (prompt) => {
  const text = await generateContent([{ text: prompt }], { jsonMode: true });
  const parsed = safeParseJSON(text);
  if (!parsed) {
    throw new Error("AI service returned a response that could not be parsed");
  }
  return parsed;
};

/** JSON-structured generation with one or more images attached (vision). */
export const generateJSONWithImages = async (prompt, images) => {
  const parts = [
    { text: prompt },
    ...images.map((img) => ({ inlineData: { mimeType: img.mimeType, data: img.base64 } })),
  ];
  const text = await generateContent(parts, { jsonMode: true });
  const parsed = safeParseJSON(text);
  if (!parsed) {
    throw new Error("AI service returned a response that could not be parsed");
  }
  return parsed;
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
export const __test__ = { resetCache: () => { cachedWorkingModel = null; }, FALLBACK_MODELS };
