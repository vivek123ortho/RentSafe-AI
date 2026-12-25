// Lists which Gemini models YOUR API key can actually call, and whether each
// supports generateContent. Run:  npm run check:gemini-models
// Uses GEMINI_API_KEY from backend/.env. Prints model ids only — never the key.
import "dotenv/config";

const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.error("GEMINI_API_KEY is not set.");
  process.exit(1);
}

const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", {
  headers: { "x-goog-api-key": key },
});
if (!res.ok) {
  console.error(`models.list failed with status ${res.status} (${res.status === 401 || res.status === 403 ? "check the key / permissions" : "see Google status page"})`);
  process.exit(1);
}
const { models = [] } = await res.json();
const usable = models
  .filter((m) => m.supportedGenerationMethods?.includes("generateContent") && /flash/i.test(m.name))
  .map((m) => m.name.replace(/^models\//, ""))
  .sort();

console.log("Flash-family models your key can call with generateContent:\n");
usable.forEach((m) => console.log("  " + m));
console.log("\nPut your choices in GEMINI_MODEL and GEMINI_FALLBACK_MODELS (comma-separated).");
