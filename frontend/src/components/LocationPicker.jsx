import { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import { FiSearch, FiMapPin } from "react-icons/fi";
import { mapService } from "../services/mapService";

const DEFAULT_CENTER = { lat: 20.5937, lng: 78.9629 }; // India, roughly centered
const DEFAULT_ZOOM = 5;
const SELECTED_ZOOM = 15;

/**
 * Keeps the map view centered on `position` whenever it changes
 * programmatically (e.g. after selecting a search result) — react-leaflet
 * doesn't auto-recenter just because the `center` prop changes after mount.
 */
const RecenterMap = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    if (position) map.setView([position.lat, position.lng], SELECTED_ZOOM);
  }, [position?.lat, position?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
};

/**
 * Listens for map clicks and reports the clicked lat/lng back up.
 */
const ClickHandler = ({ onSelect }) => {
  useMapEvents({
    click(e) {
      onSelect({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
};

const LocationPicker = ({ onLocationChange }) => {
  const [position, setPosition] = useState(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [resolvedAddress, setResolvedAddress] = useState("");
  const containerRef = useRef(null);

  const handleSelect = async (pos) => {
    setPosition(pos);
    setResults([]);
    onLocationChange({ lat: pos.lat, lng: pos.lng });

    // Reverse geocode just for display confirmation — doesn't overwrite any form fields
    try {
      const res = await mapService.reverseGeocode(pos.lat, pos.lng);
      setResolvedAddress(res.displayName || "");
    } catch {
      setResolvedAddress("");
    }
  };

  const handleSearch = async (e) => {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await mapService.geocode(query.trim());
      setResults(res.results || []);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleResultClick = (result) => {
    // Explicitly coerce to numbers — coordinates should never be stored as
    // strings, even though the backend already returns them parsed.
    handleSelect({ lat: Number(result.lat), lng: Number(result.lon) });
    setResults([]); // close dropdown
    setQuery(result.displayName);
  };

  const handleInputKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  };

  // Close suggestion list on outside click
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setResults([]);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={containerRef}>
      <label className="block text-sm font-medium mb-2">Property location</label>

      <div className="flex gap-2 mb-2 relative">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Search an address..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/50 dark:bg-black/20 border border-white/20 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          {results.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-900 rounded-xl shadow-lg border border-white/20 z-[1000] max-h-56 overflow-y-auto">
              {results.map((r, i) => (
                <button
                  type="button"
                  key={i}
                  onClick={() => handleResultClick(r)}
                  className="w-full text-left px-3 py-2.5 text-xs hover:bg-primary-50 dark:hover:bg-primary-500/10 transition flex items-start gap-2"
                >
                  <FiMapPin className="text-primary-500 flex-shrink-0 mt-0.5" size={13} />
                  {r.displayName}
                </button>
              ))}
            </div>
          )}
        </div>
        <button type="button" onClick={handleSearch} disabled={searching} className="btn-gradient !py-2 !px-4 text-sm whitespace-nowrap">
          {searching ? "..." : "Search"}
        </button>
      </div>

      <div className="rounded-xl overflow-hidden border border-white/20" style={{ height: 280 }}>
        <MapContainer
          center={[DEFAULT_CENTER.lat, DEFAULT_CENTER.lng]}
          zoom={DEFAULT_ZOOM}
          style={{ height: "100%", width: "100%" }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onSelect={handleSelect} />
          {position && (
            <>
              <Marker position={[position.lat, position.lng]} />
              <RecenterMap position={position} />
            </>
          )}
        </MapContainer>
      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
        {position
          ? `📍 ${resolvedAddress || `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`}`
          : "Search an address above or click directly on the map to set the property location"}
      </p>
    </div>
  );
};

export default LocationPicker;
