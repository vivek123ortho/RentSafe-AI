import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { FiSearch, FiMapPin, FiHome } from "react-icons/fi";
import { propertyService } from "../services/propertyService";

const SearchBar = ({ value, onSearch }) => {
  const [query, setQuery] = useState(value || "");
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  // Debounced suggestion fetch
  useEffect(() => {
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await propertyService.getSuggestions(query.trim());
        setSuggestions(res.suggestions || []);
      } catch {
        setSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setShowDropdown(false);
    onSearch(query.trim());
  };

  const handleSuggestionClick = (suggestion) => {
    setShowDropdown(false);
    if (suggestion.type === "property" && suggestion.propertyId) {
      navigate(`/properties/${suggestion.propertyId}`);
    } else {
      setQuery(suggestion.value);
      onSearch(suggestion.value);
    }
  };

  const iconFor = (type) => (type === "city" || type === "area" ? FiMapPin : FiHome);

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            placeholder="Search by city, area, or property title..."
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/50 dark:bg-black/20 border border-white/20 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <button type="submit" className="btn-gradient !px-6">
          Search
        </button>
      </form>

      {showDropdown && suggestions.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 glass-card !bg-white dark:!bg-gray-900 overflow-hidden z-30 max-h-72 overflow-y-auto">
          {suggestions.map((s, i) => {
            const Icon = iconFor(s.type);
            return (
              <button
                key={`${s.type}-${s.value}-${i}`}
                onClick={() => handleSuggestionClick(s)}
                className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm hover:bg-primary-50 dark:hover:bg-primary-500/10 transition"
              >
                <Icon size={15} className="text-primary-500 flex-shrink-0" />
                <span>{s.value}</span>
                {s.type !== "property" && (
                  <span className="ml-auto text-xs text-gray-400 capitalize">{s.type}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
