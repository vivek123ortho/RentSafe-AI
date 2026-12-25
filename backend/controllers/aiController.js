import asyncHandler from "express-async-handler";
import {
  generateText,
  generateJSON,
  generateJSONWithImages,
  generateChatReply,
  fetchImageAsBase64,
  toClientError,
} from "../services/geminiService.js";
import { validateScamAnalysis, validatePriceAnalysis } from "../utils/aiValidators.js";
import { getNearbyPlaces } from "../services/mapService.js";
import AIHistory from "../models/AIHistory.js";

/**
 * Best-effort logging to AIHistory — never blocks or fails the actual
 * response if the DB write has a problem.
 */
const logAIHistory = async ({ req, feature, input, output, success = true, errorMessage = null }) => {
  try {
    await AIHistory.create({
      user: req.user?._id || null,
      property: req.body.propertyId || null,
      feature,
      input,
      output,
      success,
      errorMessage,
    });
  } catch (err) {
    console.warn(`Failed to log AIHistory for ${feature}:`, err.message);
  }
};

/**
 * Converts a Gemini failure into the HTTP response: correct status code,
 * safe message (never Google's raw error text), stable errorCode, and a
 * Retry-After header when Google told us how long to wait. Retrying itself
 * happens once, inside geminiService — controllers never retry.
 * Returns { error, info }: throw `error` (errorHandler turns it into JSON).
 */
const failAI = (res, err, { feature, label }) => {
  const info = toClientError(err);
  console.error(`[AI] ${feature} failed: code=${info.code} status=${info.status}${err?.logDetail ? ` detail=${err.logDetail}` : ""}`);
  if (info.retryAfterSeconds) res.set("Retry-After", String(info.retryAfterSeconds));
  res.status(info.status);
  const error = new Error(`${label} could not be completed: ${info.message}`);
  error.errorCode = info.code;
  return { error, info };
};

// ---------------------------------------------------------------------------
// 1. Scam Detection
// ---------------------------------------------------------------------------
// @desc    Analyze a listing for scam risk
// @route   POST /api/ai/scam-detection
// @access  Public (optionalAuth — logged in users get history saved)
export const scamDetection = asyncHandler(async (req, res) => {
  const { rent, deposit, description, area, city, ownerInfo } = req.body;

  if (!rent || !description || !area) {
    res.status(400);
    throw new Error("rent, description, and area are required");
  }

  const prompt = `You are a rental fraud detection assistant for an Indian rental platform called RentSafe AI.
Analyze the following rental listing and assess its scam risk. Respond ONLY with a JSON object matching exactly this shape:
{
  "scamProbability": <number 0-100>,
  "riskLevel": "Low" | "Medium" | "High",
  "reasons": [<short strings explaining the assessment>],
  "missingInformation": [<short strings listing info a legitimate listing would usually have but this one lacks>],
  "negotiationTips": [<short, practical tips for the renter>],
  "recommendation": "<one sentence overall recommendation>"
}

Listing details:
- Monthly rent: Rs.${rent}
- Security deposit: Rs.${deposit || "not specified"}
- Area/locality: ${area}, ${city || ""}
- Description: ${description}
- Owner info provided: ${ownerInfo || "not specified"}

Consider: unrealistic price vs deposit ratio, vague/generic descriptions, missing owner verification details, pressure tactics implied in the wording, and inconsistencies. Be balanced -- most listings are legitimate; only flag genuine red flags.`;

  try {
    const result = await generateJSON(prompt, { validate: validateScamAnalysis });
    await logAIHistory({ req, feature: "scam_detection", input: req.body, output: result });
    res.json({ success: true, analysis: result });
  } catch (err) {
    const { error, info } = failAI(res, err, { feature: "scam_detection", label: "Scam detection" });
    await logAIHistory({ req, feature: "scam_detection", input: req.body, success: false, errorMessage: `${info.code}: ${info.message}` });
    throw error;
  }
});

// ---------------------------------------------------------------------------
// 2. Price Prediction
// ---------------------------------------------------------------------------
// @desc    Predict fair market rent and compare to the listed price
// @route   POST /api/ai/price-prediction
// @access  Public
export const pricePrediction = asyncHandler(async (req, res) => {
  const { city, area, bhk, roomSizeSqft, amenities, listedRent } = req.body;

  if (!city || !area || bhk === undefined || !listedRent) {
    res.status(400);
    throw new Error("city, area, bhk, and listedRent are required");
  }

  const prompt = `You are a rental market pricing assistant for Indian cities, used by RentSafe AI.
Estimate a fair market monthly rent for the following property and compare it to the listed rent. Respond ONLY with a JSON object matching exactly this shape:
{
  "marketRent": <estimated fair monthly rent in INR, number>,
  "listedRent": ${Number(listedRent)},
  "differencePercent": <signed number, positive means overpriced, negative means underpriced, relative to marketRent>,
  "verdict": "Underpriced" | "Fair" | "Overpriced",
  "reasoning": "<2-3 sentence explanation referencing locality, size, and amenities>"
}

Property details:
- City: ${city}
- Area/locality: ${area}
- BHK: ${bhk}
- Room size: ${roomSizeSqft ? `${roomSizeSqft} sqft` : "not specified"}
- Amenities: ${amenities ? JSON.stringify(amenities) : "not specified"}
- Listed monthly rent: Rs.${listedRent}

Base your estimate on typical rents for similar properties in that type of locality within Indian cities. Be realistic -- use your general knowledge of Indian rental markets.`;

  try {
    const result = await generateJSON(prompt, { validate: validatePriceAnalysis(listedRent) });
    await logAIHistory({ req, feature: "price_prediction", input: req.body, output: result });
    res.json({ success: true, analysis: result });
  } catch (err) {
    const { error, info } = failAI(res, err, { feature: "price_prediction", label: "Price prediction" });
    await logAIHistory({ req, feature: "price_prediction", input: req.body, success: false, errorMessage: `${info.code}: ${info.message}` });
    throw error;
  }
});

// ---------------------------------------------------------------------------
// 3. Review Summarizer
// ---------------------------------------------------------------------------
// @desc    Summarize a set of property reviews into key themes
// @route   POST /api/ai/review-summary
// @access  Public
// Note: accepts raw review text for now since the Review collection/UI
// arrives in Phase 6 -- once reviews exist, this can be called with reviews
// fetched from the database instead of ad-hoc text.
export const reviewSummary = asyncHandler(async (req, res) => {
  const { reviews } = req.body;

  if (!Array.isArray(reviews) || reviews.length === 0) {
    res.status(400);
    throw new Error("reviews must be a non-empty array of review text strings");
  }

  const prompt = `You are summarizing tenant reviews for a rental property on RentSafe AI. Respond ONLY with a JSON object matching exactly this shape:
{
  "summary": "<a natural 2-3 sentence summary capturing the overall consensus>",
  "positives": [<short strings, key positive themes>],
  "negatives": [<short strings, key negative/concern themes>],
  "overallSentiment": "Positive" | "Mixed" | "Negative"
}

Reviews:
${reviews.map((r, i) => `${i + 1}. ${r}`).join("\n")}`;

  try {
    const result = await generateJSON(prompt);
    await logAIHistory({ req, feature: "review_summary", input: { reviewCount: reviews.length }, output: result });
    res.json({ success: true, analysis: result });
  } catch (err) {
    const { error, info } = failAI(res, err, { feature: "review_summary", label: "Review summarization" });
    await logAIHistory({ req, feature: "review_summary", input: { reviewCount: reviews.length }, success: false, errorMessage: `${info.code}: ${info.message}` });
    throw error;
  }
});

// ---------------------------------------------------------------------------
// 4. Area Guide
// ---------------------------------------------------------------------------
// @desc    Generate a structured guide about a locality
// @route   POST /api/ai/area-guide
// @access  Public
export const areaGuide = asyncHandler(async (req, res) => {
  const { area, city, lat, lon, question } = req.body;

  if (!area || !city) {
    res.status(400);
    throw new Error("area and city are required");
  }

  // If coordinates are provided, ground the AI's answer with real nearby-place
  // counts from Phase 4's Overpass integration, instead of relying purely on
  // the model's general knowledge.
  let groundingContext = "";
  let nearbyCounts = null;
  if (lat && lon) {
    try {
      const places = await getNearbyPlaces(parseFloat(lat), parseFloat(lon), 2000);
      nearbyCounts = places.reduce((acc, p) => {
        acc[p.category] = (acc[p.category] || 0) + 1;
        return acc;
      }, {});
      groundingContext = `\n\nReal nearby-place counts within 2km (from OpenStreetMap data, use these as ground truth where relevant): ${JSON.stringify(nearbyCounts)}`;
    } catch {
      // Nearby-places lookup failing shouldn't block the area guide -- just skip grounding
    }
  }

  const prompt = `You are a local area guide assistant for renters on RentSafe AI, focused on Indian cities.
${question ? `The user specifically asked: "${question}"` : ""}
Provide a structured guide about ${area}, ${city} for someone considering renting there (especially students/young professionals). Respond ONLY with a JSON object matching exactly this shape:
{
  "safety": "<short assessment>",
  "transportation": "<short assessment>",
  "nightlife": "<short assessment>",
  "internet": "<short assessment>",
  "hospitals": "<short assessment>",
  "food": "<short assessment>",
  "averageRent": "<typical rent range for this area, e.g. 'Rs.12,000 - Rs.20,000/month for a 1BHK'>",
  "costOfLiving": "<short assessment>",
  "nearbyColleges": "<short assessment, name a few if known>",
  "overallVerdict": "<one sentence summary recommendation>"
}${groundingContext}`;

  try {
    const result = await generateJSON(prompt);
    await logAIHistory({ req, feature: "area_guide", input: { area, city, question }, output: result });
    res.json({ success: true, guide: result, nearbyCounts });
  } catch (err) {
    const { error, info } = failAI(res, err, { feature: "area_guide", label: "Area guide" });
    await logAIHistory({ req, feature: "area_guide", input: { area, city, question }, success: false, errorMessage: `${info.code}: ${info.message}` });
    throw error;
  }
});

// ---------------------------------------------------------------------------
// 5. Chatbot
// ---------------------------------------------------------------------------
// @desc    Conversational rental assistant
// @route   POST /api/ai/chatbot
// @access  Public
export const chatbot = asyncHandler(async (req, res) => {
  const { message, history, propertyContext } = req.body;

  if (!message || !message.trim()) {
    res.status(400);
    throw new Error("message is required");
  }

  const systemPreamble = `You are RentSafe AI's helpful rental assistant for an Indian rental platform. You help renters understand listings, know if a deposit/rent seems normal, whether it's safe to negotiate, and suggest what to look out for. Keep answers concise, friendly, and practical (2-4 sentences unless more detail is clearly needed). Never invent specific facts about a property you weren't given.${
    propertyContext ? `\n\nContext about the property currently being discussed: ${JSON.stringify(propertyContext)}` : ""
  }`;

  // Gemini's current release notes flag "prefilled model turns" (a fake
  // assistant-role reply inserted before any real user message, used as a
  // system-prompt trick) as unsupported on the 3.x model family. Instead,
  // the system preamble is folded directly into a real "user" turn. Since
  // this backend is stateless (the frontend resends the full conversation
  // history on every call — see ChatWidget.jsx), the instructions are
  // folded into every request's current message rather than trying to
  // detect "is this the first turn", which would be unreliable given the
  // frontend's canned greeting message.
  // Gemini's contents array must start with a "user" turn. The frontend
  // ChatWidget seeds its local message state with a canned greeting as a
  // "model"-role message (see ChatWidget.jsx), which would otherwise become
  // history[0] on the very first real exchange and get rejected. Strip any
  // leading non-user turns defensively so this works regardless of what the
  // frontend sends.
  const cleanedHistory = Array.isArray(history) ? [...history] : [];
  while (cleanedHistory.length > 0 && cleanedHistory[0].role !== "user") {
    cleanedHistory.shift();
  }

  const messages = [
    ...cleanedHistory,
    { role: "user", text: `${systemPreamble}\n\nUser's question: ${message.trim()}` },
  ];

  try {
    const reply = await generateChatReply(messages);
    await logAIHistory({ req, feature: "chatbot", input: { message }, output: { reply } });
    res.json({ success: true, reply });
  } catch (err) {
    const { error, info } = failAI(res, err, { feature: "chatbot", label: "Chat assistant" });
    await logAIHistory({ req, feature: "chatbot", input: { message }, success: false, errorMessage: `${info.code}: ${info.message}` });
    throw error;
  }
});

// ---------------------------------------------------------------------------
// 6. Image Analysis
// ---------------------------------------------------------------------------
// @desc    Analyze property photos for quality/authenticity issues
// @route   POST /api/ai/image-analysis
// @access  Public
// Accepts EITHER multipart file uploads (req.files, via the shared `upload`
// middleware -- used when analyzing photos before they're uploaded to
// Cloudinary, e.g. during Add Property) OR a JSON body { imageUrls: [...] }
// (used to re-analyze already-published Cloudinary images).
export const imageAnalysis = asyncHandler(async (req, res) => {
  const imageUrls = req.body?.imageUrls;
  const uploadedFiles = req.files;

  if ((!uploadedFiles || uploadedFiles.length === 0) && (!Array.isArray(imageUrls) || imageUrls.length === 0)) {
    res.status(400);
    throw new Error("Provide either uploaded image files or an imageUrls array");
  }

  let images;
  try {
    if (uploadedFiles && uploadedFiles.length > 0) {
      images = uploadedFiles.map((file) => ({
        base64: file.buffer.toString("base64"),
        mimeType: file.mimetype,
      }));
    } else {
      images = await Promise.all(imageUrls.slice(0, 10).map((url) => fetchImageAsBase64(url)));
    }
  } catch (err) {
    res.status(400);
    throw new Error(`Failed to load one or more images for analysis: ${err.message}`);
  }

  const prompt = `You are analyzing property listing photos for a rental platform (RentSafe AI) to help detect quality or authenticity issues. For EACH image provided (in order), assess it. Respond ONLY with a JSON object matching exactly this shape:
{
  "overallQuality": "Good" | "Fair" | "Poor",
  "images": [
    {
      "index": <0-based index matching the image order>,
      "issues": [<short strings, e.g. "poor lighting", "visible water damage on ceiling", "blurry/low resolution">],
      "isLikelyStockOrFake": <boolean, true if the image looks like a generic stock photo or doesn't look like a real amateur listing photo>,
      "qualityScore": <0-100, higher is better>
    }
  ],
  "summary": "<1-2 sentence overall summary across all images>"
}

Look specifically for: damaged/cracked walls, poor or inadequate lighting, signs of water leakage or damp/mold, blurriness or low resolution, and signs the image may be a stock photo rather than an actual photo of the unit.`;

  try {
    const result = await generateJSONWithImages(prompt, images);
    await logAIHistory({
      req,
      feature: "image_analysis",
      input: { imageCount: images.length },
      output: result,
    });
    res.json({ success: true, analysis: result });
  } catch (err) {
    const { error, info } = failAI(res, err, { feature: "image_analysis", label: "Image analysis" });
    await logAIHistory({
      req,
      feature: "image_analysis",
      input: { imageCount: images.length },
      success: false,
      errorMessage: `${info.code}: ${info.message}`,
    });
    throw error;
  }
});
