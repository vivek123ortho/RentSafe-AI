import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, CircleMarker, Popup } from "react-leaflet";
import { mapService, CATEGORY_META } from "../services/mapService";

const ALL_CATEGORIES = Object.keys(CATEGORY_META).filter((c) => c !== "other");

const PropertyMap = ({ lat, lng }) => {
  const [nearby, setNearby] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeCategories, setActiveCategories] = useState(["hospital", "college", "metro", "bus_stop"]);

  useEffect(() => {
    if (!lat || !lng) return;
    const fetchNearby = async () => {
      setLoading(true);
      try {
        const res = await mapService.getNearby(lat, lng, 1500, activeCategories);
        setNearby(res.places || []);
      } catch {
        setNearby([]);
      } finally {
        setLoading(false);
      }
    };
    fetchNearby();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, activeCategories.join(",")]);

  const toggleCategory = (cat) => {
    setActiveCategories((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  };

  if (!lat || !lng) {
    return (
      <div className="glass-card p-6 text-center text-sm text-gray-500 dark:text-gray-400">
        Location not available for this property
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden">
      <div className="p-4 pb-2">
        <h3 className="font-semibold mb-3">Location & Nearby Places</h3>
        <div className="flex flex-wrap gap-2">
          {ALL_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const isActive = activeCategories.includes(cat);
            return (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition"
                style={{
                  backgroundColor: isActive ? meta.color : "transparent",
                  borderColor: meta.color,
                  color: isActive ? "#fff" : meta.color,
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: isActive ? "#fff" : meta.color }} />
                {meta.label}
              </button>
            );
          })}
        </div>
        {loading && <p className="text-xs text-gray-400 mt-2">Loading nearby places...</p>}
      </div>

      <div style={{ height: 320 }}>
        <MapContainer center={[lat, lng]} zoom={15} style={{ height: "100%", width: "100%" }} scrollWheelZoom={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[lat, lng]}>
            <Popup>This property</Popup>
          </Marker>

          {nearby.map((place) => {
            const meta = CATEGORY_META[place.category] || CATEGORY_META.other;
            return (
              <CircleMarker
                key={place.id}
                center={[place.lat, place.lon]}
                radius={7}
                pathOptions={{ color: meta.color, fillColor: meta.color, fillOpacity: 0.8 }}
              >
                <Popup>
                  <strong>{place.name}</strong>
                  <br />
                  <span style={{ color: meta.color }}>{meta.label}</span>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
};

export default PropertyMap;
