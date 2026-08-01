import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { FiMapPin, FiShield, FiTruck, FiMoon, FiWifi, FiHeart, FiCoffee, FiDollarSign, FiBook } from "react-icons/fi";
import { aiService } from "../services/aiService";
import { mapService } from "../services/mapService";

const GUIDE_FIELDS = [
  { key: "safety", label: "Safety", icon: FiShield },
  { key: "transportation", label: "Transportation", icon: FiTruck },
  { key: "nightlife", label: "Nightlife", icon: FiMoon },
  { key: "internet", label: "Internet", icon: FiWifi },
  { key: "hospitals", label: "Hospitals", icon: FiHeart },
  { key: "food", label: "Food", icon: FiCoffee },
  { key: "costOfLiving", label: "Cost of Living", icon: FiDollarSign },
  { key: "nearbyColleges", label: "Nearby Colleges", icon: FiBook },
];

const AreaGuide = () => {
  const [searchParams] = useSearchParams();
  const [area, setArea] = useState(searchParams.get("area") || "");
  const [city, setCity] = useState(searchParams.get("city") || "");
  const [question, setQuestion] = useState("");
  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(false);

  const lat = searchParams.get("lat");
  const lon = searchParams.get("lon");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!area.trim() || !city.trim()) {
      toast.error("Please enter both area and city");
      return;
    }
    setLoading(true);
    setGuide(null);
    try {
      let coords = { lat, lon };
      // If no coordinates were passed in via URL (e.g. user typed a fresh
      // search rather than arriving from a property page), geocode the
      // area+city so the guide can still be grounded with real nearby data.
      if (!lat || !lon) {
        try {
          const geo = await mapService.geocode(`${area}, ${city}`);
          if (geo.results?.[0]) {
            coords = { lat: geo.results[0].lat, lon: geo.results[0].lon };
          }
        } catch {
          // fine to proceed without grounding
        }
      }

      const res = await aiService.areaGuide({
        area: area.trim(),
        city: city.trim(),
        question: question.trim() || undefined,
        lat: coords.lat,
        lon: coords.lon,
      });
      setGuide(res.guide);
    } catch (err) {
      toast.error(err.response?.data?.message || "Area guide is temporarily unavailable");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full px-4 py-3 rounded-xl bg-white/50 dark:bg-black/20 border border-white/20 focus:outline-none focus:ring-2 focus:ring-primary-500";

  return (
    <div className="min-h-screen p-6 max-w-3xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold mb-1">AI Area Guide</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
          Ask about any neighborhood — safety, transport, cost of living, and more
        </p>

        <form onSubmit={handleSubmit} className="glass-card p-6 mb-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <input
              placeholder="Area / locality (e.g. Hinjewadi)"
              className={inputClass}
              value={area}
              onChange={(e) => setArea(e.target.value)}
            />
            <input
              placeholder="City (e.g. Pune)"
              className={inputClass}
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>
          <input
            placeholder='Optional: ask something specific, e.g. "Is this good for students?"'
            className={inputClass}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button type="submit" disabled={loading} className="btn-gradient w-full">
            {loading ? "Generating guide..." : "Get Area Guide"}
          </button>
        </form>

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton h-24 w-full" />
            ))}
          </div>
        )}

        {guide && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="glass-card p-5 mb-4 flex items-start gap-3">
              <FiMapPin className="text-primary-500 flex-shrink-0 mt-1" size={20} />
              <div>
                <p className="font-semibold mb-1">
                  {area}, {city}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300">{guide.overallVerdict}</p>
              </div>
            </div>

            <div className="glass-card p-5 mb-4">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Average Rent</p>
              <p className="font-semibold text-primary-500">{guide.averageRent}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {GUIDE_FIELDS.map(({ key, label, icon: Icon }) => (
                <div key={key} className="glass-card p-4">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Icon className="text-primary-500" size={16} />
                    <p className="text-sm font-semibold">{label}</p>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">{guide[key]}</p>
                </div>
              ))}
            </div>

            <p className="text-xs text-gray-400 mt-4 text-center">
              AI-generated guide, grounded with real nearby-place data where available
            </p>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default AreaGuide;
