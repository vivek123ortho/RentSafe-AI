import api from "./api";

export const reviewService = {
  getByProperty: (propertyId) =>
    api.get(`/review/property/${propertyId}`).then((res) => res.data),

  create: (data, images = []) => {
    const formData = new FormData();
    formData.append("propertyId", data.propertyId);
    formData.append("rating", data.rating);
    formData.append("comment", data.comment);
    images.forEach((file) => formData.append("images", file));
    return api
      .post("/review", formData, { headers: { "Content-Type": "multipart/form-data" } })
      .then((res) => res.data);
  },

  toggleLike: (reviewId) => api.put(`/review/${reviewId}/like`).then((res) => res.data),

  report: (reviewId) => api.post(`/review/${reviewId}/report`).then((res) => res.data),

  delete: (reviewId) => api.delete(`/review/${reviewId}`).then((res) => res.data),
};
