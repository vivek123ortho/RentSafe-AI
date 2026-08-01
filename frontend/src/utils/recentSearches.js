const STORAGE_KEY = "rentsafe_recent_searches";
const MAX_ITEMS = 8;

export const getRecentSearches = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const addRecentSearch = (query) => {
  if (!query || !query.trim()) return;
  try {
    const existing = getRecentSearches().filter((q) => q.toLowerCase() !== query.toLowerCase());
    const updated = [query.trim(), ...existing].slice(0, MAX_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // localStorage can fail in private-browsing modes or if full — not critical, fail silently
  }
};

export const clearRecentSearches = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // non-critical
  }
};
