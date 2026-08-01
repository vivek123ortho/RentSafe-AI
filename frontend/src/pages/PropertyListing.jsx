import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { FiFilter, FiSearch, FiGrid, FiMap } from "react-icons/fi";
import { propertyService } from "../services/propertyService";
import PropertyCard from "../components/PropertyCard";
import FilterSidebar from "../components/FilterSidebar";
import SearchBar from "../components/SearchBar";
import PropertiesMapView from "../components/PropertiesMapView";
import { addRecentSearch } from "../utils/recentSearches";

// Query params that represent an active filter (used to detect "any filters applied?")
const FILTER_KEYS = ["city", "state", "minPrice", "maxPrice", "propertyType", "bhk", "amenities", "search"];

const PropertyListing = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ pages: 1, total: 0 });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [viewMode, setViewMode] = useState("grid"); // "grid" | "map"

  // Derive current filter state directly from the URL — this is the single
  // source of truth, so filters survive refresh/back-button/sharing a link.
  const filters = Object.fromEntries(searchParams.entries());
  const page = parseInt(filters.page) || 1;

  const hasActiveFilters = FILTER_KEYS.some((key) => filters[key]);

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    try {
      const res = await propertyService.getAll({ ...filters, page });
      setProperties(res.properties);
      setPagination(res.pagination);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load properties");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  // Merges partial filter changes into the URL, always resetting to page 1
  // (changing a filter mid-pagination should restart from the top).
  const updateFilters = (partial) => {
    const next = { ...filters, ...partial, page: "1" };
    Object.keys(next).forEach((key) => {
      if (next[key] === undefined || next[key] === "" || next[key] === null) delete next[key];
    });
    setSearchParams(next);
  };

  const resetFilters = () => setSearchParams({});

  const goToPage = (newPage) => {
    setSearchParams({ ...filters, page: String(newPage) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen p-4 sm:p-6 max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h1 className="text-2xl font-bold mb-4">Available Rentals</h1>
        <SearchBar
          value={filters.search || ""}
          onSearch={(q) => {
            if (q) addRecentSearch(q);
            updateFilters({ search: q });
          }}
        />
      </motion.div>

      <div className="flex gap-6">
        <FilterSidebar
          filters={filters}
          onChange={updateFilters}
          onReset={resetFilters}
          isOpen={drawerOpen}
          onClose={() => setDrawerOpen(false)}
        />

        <div className="flex-1 min-w-0">
          {/* Mobile filter trigger + result count + view toggle */}
          <div className="flex items-center justify-between mb-4 gap-2">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {loading ? "Loading..." : `${pagination.total} propert${pagination.total === 1 ? "y" : "ies"} found`}
            </p>
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center rounded-lg bg-white/50 dark:bg-black/20 border border-white/20 p-1">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition ${
                    viewMode === "grid" ? "bg-primary-500 text-white" : "text-gray-600 dark:text-gray-300"
                  }`}
                >
                  <FiGrid size={14} /> Grid
                </button>
                <button
                  onClick={() => setViewMode("map")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition ${
                    viewMode === "map" ? "bg-primary-500 text-white" : "text-gray-600 dark:text-gray-300"
                  }`}
                >
                  <FiMap size={14} /> Map
                </button>
              </div>
              <button
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden flex items-center gap-2 px-4 py-2 rounded-lg bg-white/50 dark:bg-black/20 border border-white/20 text-sm font-medium"
              >
                <FiFilter size={15} /> Filters
                {hasActiveFilters && <span className="w-1.5 h-1.5 rounded-full bg-primary-500" />}
              </button>
            </div>
          </div>

          {viewMode === "map" && !loading && properties.length > 0 ? (
            <PropertiesMapView properties={properties} />
          ) : loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="glass-card overflow-hidden">
                  <div className="skeleton h-48 w-full rounded-none" />
                  <div className="p-4 space-y-2">
                    <div className="skeleton h-4 w-3/4" />
                    <div className="skeleton h-3 w-1/2" />
                    <div className="skeleton h-5 w-1/3 mt-3" />
                  </div>
                </div>
              ))}
            </div>
          ) : properties.length === 0 ? (
            <div className="glass-card text-center py-20 px-6">
              <FiSearch className="mx-auto mb-4 text-gray-300 dark:text-gray-600" size={40} />
              {hasActiveFilters ? (
                <>
                  <p className="font-medium mb-1">No properties match your filters</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    Try widening your price range or clearing a few filters
                  </p>
                  <button onClick={resetFilters} className="btn-gradient">
                    Clear Filters
                  </button>
                </>
              ) : (
                <p className="text-gray-500 dark:text-gray-400">No properties listed yet. Check back soon!</p>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {properties.map((property) => (
                  <PropertyCard key={property._id} property={property} />
                ))}
              </div>

              {pagination.pages > 1 && (
                <div className="flex justify-center gap-2 mt-8 flex-wrap">
                  {Array.from({ length: pagination.pages }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => goToPage(i + 1)}
                      className={`w-9 h-9 rounded-lg text-sm font-medium transition ${
                        page === i + 1
                          ? "bg-primary-500 text-white"
                          : "bg-white/40 dark:bg-black/20 text-gray-600 dark:text-gray-300"
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PropertyListing;
