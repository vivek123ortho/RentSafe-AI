// Uses Node's built-in global fetch (available Node 18+), so no new
// backend dependency is required for this phase.

const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";
const OVERPASS_BASE = "https://overpass-api.de/api/interpreter";

// Nominatim's usage policy requires a descriptive User-Agent identifying the
// application. Browsers block JS from setting this header, which is the
// main reason these calls are proxied through the backend rather than
// called directly from the frontend.
const USER_AGENT = "RentSafeAI/1.0 (https://rentsafe.ai; contact@rentsafe.ai)";

/**
 * fetch() with a client-side timeout. Without this, a slow/hanging Overpass
 * or Nominatim response could stall the request indefinitely. On timeout,
 * the underlying fetch is aborted and an error is thrown (callers decide
 * how to handle it — Overpass calls treat this as "no results", Nominatim
 * calls surface it as a real error since geocoding has no safe fallback).
 */
const fetchWithTimeout = async (url, options = {}, timeoutMs = 15000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

// Short-lived in-memory cache for nearby-places lookups. Keyed on rounded
// coordinates + radius + the exact set of categories requested, so repeat
// requests for the same map view (e.g. re-rendering, toggling the same
// category back on) reuse the previous Overpass result instead of firing
// a fresh request. This is intentionally simple (no external cache/Redis)
// since it only needs to survive a single server process's uptime.
const NEARBY_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const nearbyCache = new Map();

const getNearbyCacheKey = (lat, lon, radius, categories) =>
  `${lat.toFixed(4)}|${lon.toFixed(4)}|${radius}|${[...categories].sort().join(",")}`;

const getFromNearbyCache = (key) => {
  const entry = nearbyCache.get(key);
  if (!entry) return undefined;
  if (Date.now() - entry.timestamp > NEARBY_CACHE_TTL_MS) {
    nearbyCache.delete(key);
    return undefined;
  }
  return entry.places;
};

const setNearbyCache = (key, places) => {
  nearbyCache.set(key, { places, timestamp: Date.now() });
};

// Maps our internal category names to the OSM tags that represent them.
// A category can map to multiple tags (e.g. "college" covers both
// amenity=college and amenity=university).
export const CATEGORY_TAGS = {
  hospital: [["amenity", "hospital"]],
  college: [["amenity", "college"], ["amenity", "university"]],
  metro: [["station", "subway"], ["railway", "subway_entrance"]],
  bus_stop: [["highway", "bus_stop"], ["amenity", "bus_station"]],
  restaurant: [["amenity", "restaurant"]],
  pharmacy: [["amenity", "pharmacy"]],
  police: [["amenity", "police"]],
  supermarket: [["shop", "supermarket"]],
};

export const VALID_CATEGORIES = Object.keys(CATEGORY_TAGS);

/**
 * Forward geocoding: turns a free-text address into candidate lat/lng results.
 *
 * Issue 3 fix: very specific addresses (e.g. "Flat 502, Green Valley
 * Residency, Hinjewadi, Pune") often return zero results from Nominatim
 * because the exact string doesn't match any indexed place. Rather than
 * giving up, we progressively simplify the query by dropping the leading
 * (most specific) comma-separated segment and retrying, until either some
 * result is found or we run out of segments to drop.
 */
export const geocodeAddress = async (address) => {
  const tryQuery = async (query) => {
    const url = `${NOMINATIM_BASE}/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`;
    const response = await fetchWithTimeout(url, { headers: { "User-Agent": USER_AGENT } });

    if (!response.ok) {
      throw new Error("Geocoding service is currently unavailable");
    }

    const data = await response.json();
    return data.map((item) => ({
      displayName: item.display_name,
      lat: parseFloat(item.lat),
      lon: parseFloat(item.lon),
      type: item.type,
      address: item.address || {},
    }));
  };

  // Build a list of progressively simpler queries: the full address first,
  // then with each leading segment dropped in turn (e.g. "Flat 502, Green
  // Valley Residency, Hinjewadi, Pune" -> "Green Valley Residency, Hinjewadi,
  // Pune" -> "Hinjewadi, Pune" -> "Pune").
  const segments = address.split(",").map((s) => s.trim()).filter(Boolean);
  const candidateQueries = [address];
  for (let i = 1; i < segments.length; i++) {
    candidateQueries.push(segments.slice(i).join(", "));
  }

  let lastError = null;
  for (let i = 0; i < candidateQueries.length; i++) {
    lastError = null; // reset each attempt — only the final attempt's error matters
    try {
      const results = await tryQuery(candidateQueries[i]);
      if (results.length > 0) return results;
    } catch (err) {
      lastError = err;
    }
  }

  // Every attempt came back empty or failed. If the very last (simplest,
  // most likely to succeed) fallback failed due to a real service error
  // (network/timeout/non-ok), surface that — the problem is Nominatim being
  // unavailable, not "this address doesn't exist". Otherwise, it's a
  // genuine "nothing found even for the simplified query".
  if (lastError) {
    throw lastError;
  }
  return [];
};

/**
 * Reverse geocoding: turns lat/lng into a readable address (used when a
 * user clicks a point on the map instead of typing an address).
 */
export const reverseGeocode = async (lat, lon) => {
  const url = `${NOMINATIM_BASE}/reverse?format=json&lat=${lat}&lon=${lon}&addressdetails=1`;
  const response = await fetchWithTimeout(url, { headers: { "User-Agent": USER_AGENT } });

  if (!response.ok) {
    throw new Error("Reverse geocoding service is currently unavailable");
  }

  const data = await response.json();
  return {
    displayName: data.display_name || null,
    address: data.address || {},
  };
};

/**
 * Builds an Overpass QL query fetching nodes + ways for the requested
 * categories within `radius` meters of the given point.
 */
const buildOverpassQuery = (lat, lon, radius, categories) => {
  const statements = categories
    .flatMap((cat) => CATEGORY_TAGS[cat] || [])
    .map(
      ([key, value]) =>
        `node["${key}"="${value}"](around:${radius},${lat},${lon});\n` +
        `way["${key}"="${value}"](around:${radius},${lat},${lon});`
    )
    .join("\n");

  return `[out:json][timeout:20];\n(\n${statements}\n);\nout center 60;`;
};

/**
 * Classifies a returned OSM element back into one of our category names by
 * checking its tags — done client-side (in this service) rather than via
 * separate Overpass calls per category, to keep it to a single request.
 */
const classifyElement = (tags = {}) => {
  for (const [category, tagPairs] of Object.entries(CATEGORY_TAGS)) {
    for (const [key, value] of tagPairs) {
      if (tags[key] === value) return category;
    }
  }
  return "other";
};

/**
 * Fetches nearby places (hospitals, colleges, metro, bus stops, restaurants,
 * pharmacies, police stations, supermarkets) around a point via Overpass.
 *
 * Issue 1 fix: this never throws for recoverable failures (timeout, rate
 * limiting, malformed/non-JSON Overpass responses, network errors) — it
 * logs a warning and resolves to an empty array instead, so the API never
 * 500s just because Overpass had a bad moment or genuinely has no nearby
 * places to report.
 *
 * Issue 4 fix: results are cached in-memory for a few minutes per unique
 * (coordinates, radius, categories) combination, so repeated requests for
 * the same location don't re-hit Overpass.
 */
export const getNearbyPlaces = async (lat, lon, radius = 1500, categories = VALID_CATEGORIES) => {
  const validCategories = categories.filter((c) => CATEGORY_TAGS[c]);
  if (validCategories.length === 0) return [];

  const cacheKey = getNearbyCacheKey(lat, lon, radius, validCategories);
  const cached = getFromNearbyCache(cacheKey);
  if (cached) return cached;

  const query = buildOverpassQuery(lat, lon, radius, validCategories);

  try {
    const response = await fetchWithTimeout(
      OVERPASS_BASE,
      {
        method: "POST",
        headers: {
          "Content-Type": "text/plain",
          "User-Agent": USER_AGENT,
        },
        body: query,
      },
      20000
    );

    if (!response.ok) {
      console.warn(`Overpass API returned ${response.status} for categories [${validCategories.join(",")}]`);
      return []; // not cached — a transient failure shouldn't suppress retries once Overpass recovers
    }

    let data;
    try {
      data = await response.json();
    } catch (parseErr) {
      // Overpass sometimes returns an HTML/text error body (e.g. when it
      // hits its own internal timeout) instead of JSON — this is the exact
      // failure mode that previously caused intermittent 500s.
      console.warn("Overpass API returned a non-JSON response:", parseErr.message);
      return []; // not cached, same reasoning as above
    }

    if (!Array.isArray(data?.elements)) {
      console.warn("Overpass API response missing an elements array");
      return []; // not cached, same reasoning as above
    }

    const places = data.elements
      .map((el) => {
        const placeLat = el.lat ?? el.center?.lat;
        const placeLon = el.lon ?? el.center?.lon;
        if (!placeLat || !placeLon) return null;

        return {
          id: el.id,
          name: el.tags?.name || "Unnamed",
          category: classifyElement(el.tags),
          lat: placeLat,
          lon: placeLon,
        };
      })
      .filter(Boolean);

    setNearbyCache(cacheKey, places);
    return places;
  } catch (err) {
    // Network failure, DNS error, or the AbortController timeout firing —
    // all recoverable from the caller's point of view: just no places.
    console.warn(`Nearby places lookup failed for [${validCategories.join(",")}]:`, err.message);
    return [];
  }
};
