// Checks that what Gemini returned has the shape the frontend relies on.
// Each validator returns the (lightly normalized) object or throws Error
// naming the broken FIELD (never the content). Nothing is invented: if a
// required field is missing or wrong, the attempt fails instead of the
// backend making up a number.

const isFiniteNumber = (v) => typeof v === "number" && Number.isFinite(v);

const canonicalEnum = (value, allowed, field) => {
  const match = allowed.find((a) => typeof value === "string" && a.toLowerCase() === value.trim().toLowerCase());
  if (!match) throw new Error(`${field} must be one of ${allowed.join("/")}`);
  return match;
};

const optionalStringArray = (value, field) => {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.some((v) => typeof v !== "string")) {
    throw new Error(`${field} must be an array of strings`);
  }
  return value;
};

export const validateScamAnalysis = (obj) => {
  if (!isFiniteNumber(obj.scamProbability) || obj.scamProbability < 0 || obj.scamProbability > 100) {
    throw new Error("scamProbability must be a number between 0 and 100");
  }
  const out = {
    ...obj,
    riskLevel: canonicalEnum(obj.riskLevel, ["Low", "Medium", "High"], "riskLevel"),
    reasons: optionalStringArray(obj.reasons, "reasons"),
    missingInformation: optionalStringArray(obj.missingInformation, "missingInformation"),
    negotiationTips: optionalStringArray(obj.negotiationTips, "negotiationTips"),
  };
  if (out.recommendation !== undefined && typeof out.recommendation !== "string") {
    throw new Error("recommendation must be a string");
  }
  return out;
};

export const validatePriceAnalysis = (listedRent) => (obj) => {
  if (!isFiniteNumber(obj.marketRent) || obj.marketRent <= 0) {
    throw new Error("marketRent must be a positive number");
  }
  if (!isFiniteNumber(obj.differencePercent)) {
    throw new Error("differencePercent must be a number");
  }
  if (obj.reasoning !== undefined && typeof obj.reasoning !== "string") {
    throw new Error("reasoning must be a string");
  }
  return {
    ...obj,
    verdict: canonicalEnum(obj.verdict, ["Underpriced", "Fair", "Overpriced"], "verdict"),
    // The listed rent is the user's own input, so always echo it back exactly.
    listedRent: Number(listedRent),
  };
};
