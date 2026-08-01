import api from "./api";

export const mapService = {
  geocode: (address) => api.get("/map/geocode", { params: { address } }).then((res) => res.data),

  reverseGeocode: (lat, lon) =>
    api.get("/map/reverse", { params: { lat, lon } }).then((res) => res.data),

  getNearby: (lat, lon, radius, categories) =>
    api
      .get("/map/nearby", {
        params: { lat, lon, radius, categories: categories?.join(",") },
      })
      .then((res) => res.data),
};

// Shared metadata for nearby-place categories — used for legend colors/labels
// across PropertyMap and any future map views.
export const CATEGORY_META = {
  hospital: { label: "Hospital", color: "#ef4444" },
  college: { label: "College", color: "#3366ff" },
  metro: { label: "Metro", color: "#8b5cf6" },
  bus_stop: { label: "Bus Stop", color: "#f59e0b" },
  restaurant: { label: "Restaurant", color: "#10b981" },
  pharmacy: { label: "Pharmacy", color: "#ec4899" },
  police: { label: "Police", color: "#0ea5e9" },
  supermarket: { label: "Supermarket", color: "#84cc16" },
  other: { label: "Other", color: "#6b7280" },
};
