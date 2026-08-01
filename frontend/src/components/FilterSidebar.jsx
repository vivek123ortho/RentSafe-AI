import { motion, AnimatePresence } from "framer-motion";
import { FiX } from "react-icons/fi";

const AMENITY_OPTIONS = [
  { key: "parking", label: "Parking" },
  { key: "petFriendly", label: "Pet Friendly" },
  { key: "wifi", label: "WiFi" },
  { key: "powerBackup", label: "Power Backup" },
  { key: "lift", label: "Lift" },
  { key: "security", label: "Security" },
];

const PROPERTY_TYPES = [
  { value: "", label: "Any type" },
  { value: "apartment", label: "Apartment" },
  { value: "independent_house", label: "Independent House" },
  { value: "villa", label: "Villa" },
  { value: "pg", label: "PG" },
  { value: "studio", label: "Studio" },
  { value: "other", label: "Other" },
];

/**
 * Shared filter form UI. Rendered directly on desktop (static sidebar),
 * and inside a slide-in drawer overlay on mobile.
 */
const FilterForm = ({ filters, onChange, onReset }) => {
  const inputClass =
    "w-full px-3 py-2 rounded-lg bg-white/50 dark:bg-black/20 border border-white/20 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500";

  const toggleAmenity = (key) => {
    const current = filters.amenities ? filters.amenities.split(",").filter(Boolean) : [];
    const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
    onChange({ amenities: next.join(",") });
  };

  const selectedAmenities = filters.amenities ? filters.amenities.split(",").filter(Boolean) : [];

  return (
    <div className="space-y-5">
      <div>
        <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">City</label>
        <input
          className={inputClass}
          placeholder="e.g. Pune"
          value={filters.city || ""}
          onChange={(e) => onChange({ city: e.target.value })}
        />
      </div>

      <div>
        <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">State</label>
        <input
          className={inputClass}
          placeholder="e.g. Maharashtra"
          value={filters.state || ""}
          onChange={(e) => onChange({ state: e.target.value })}
        />
      </div>

      <div>
        <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Price Range (₹/mo)</label>
        <div className="flex gap-2">
          <input
            type="number"
            min="0"
            className={inputClass}
            placeholder="Min"
            value={filters.minPrice || ""}
            onChange={(e) => onChange({ minPrice: e.target.value })}
          />
          <input
            type="number"
            min="0"
            className={inputClass}
            placeholder="Max"
            value={filters.maxPrice || ""}
            onChange={(e) => onChange({ maxPrice: e.target.value })}
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Property Type</label>
        <select
          className={inputClass}
          value={filters.propertyType || ""}
          onChange={(e) => onChange({ propertyType: e.target.value })}
        >
          {PROPERTY_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">BHK</label>
        <select
          className={inputClass}
          value={filters.bhk ?? ""}
          onChange={(e) => onChange({ bhk: e.target.value })}
        >
          <option value="">Any</option>
          <option value="0">1 RK</option>
          <option value="1">1 BHK</option>
          <option value="2">2 BHK</option>
          <option value="3">3 BHK</option>
          <option value="4">4+ BHK</option>
        </select>
      </div>

      <div>
        <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 block">Amenities</label>
        <div className="grid grid-cols-2 gap-2">
          {AMENITY_OPTIONS.map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selectedAmenities.includes(key)}
                onChange={() => toggleAmenity(key)}
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block">Sort By</label>
        <select
          className={inputClass}
          value={filters.sort || "newest"}
          onChange={(e) => onChange({ sort: e.target.value })}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      <button
        onClick={onReset}
        className="w-full py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 text-sm font-medium hover:bg-white/40 dark:hover:bg-black/20 transition"
      >
        Reset Filters
      </button>
    </div>
  );
};

const FilterSidebar = ({ filters, onChange, onReset, isOpen, onClose }) => {
  return (
    <>
      {/* Desktop static sidebar */}
      <aside className="hidden lg:block w-72 flex-shrink-0">
        <div className="glass-card p-5 sticky top-24">
          <h3 className="font-semibold mb-4">Filters</h3>
          <FilterForm filters={filters} onChange={onChange} onReset={onReset} />
        </div>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/40 z-40 lg:hidden"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              className="fixed left-0 top-0 h-full w-80 max-w-[85vw] bg-white dark:bg-gray-950 z-50 p-5 overflow-y-auto lg:hidden"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Filters</h3>
                <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
                  <FiX size={20} />
                </button>
              </div>
              <FilterForm filters={filters} onChange={onChange} onReset={onReset} />
              <button onClick={onClose} className="btn-gradient w-full mt-5">
                Show Results
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default FilterSidebar;
