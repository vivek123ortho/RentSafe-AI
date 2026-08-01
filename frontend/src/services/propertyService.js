import api from "./api";

/**
 * Builds FormData for create/update since images require multipart/form-data.
 */
const buildPropertyFormData = (data, images = []) => {
  const formData = new FormData();

  Object.entries(data).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (key === "amenities" || key === "nearby") {
      formData.append(key, JSON.stringify(value));
    } else {
      formData.append(key, value);
    }
  });

  images.forEach((file) => formData.append("images", file));

  return formData;
};

export const propertyService = {
  getAll: (params = {}) => api.get("/property", { params }).then((res) => res.data),

  getSuggestions: (q) =>
    api.get("/property/search/suggestions", { params: { q } }).then((res) => res.data),

  getById: (id) => api.get(`/property/${id}`).then((res) => res.data),

  getMyListings: () => api.get("/property/owner/my-listings").then((res) => res.data),

  create: (data, images) =>
    api
      .post("/property", buildPropertyFormData(data, images), {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((res) => res.data),

  update: (id, data, images = []) =>
    api
      .put(`/property/${id}`, buildPropertyFormData(data, images), {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((res) => res.data),

  delete: (id) => api.delete(`/property/${id}`).then((res) => res.data),

  deleteImage: (id, publicId) =>
    api.delete(`/property/${id}/images/${publicId}`).then((res) => res.data),
};
