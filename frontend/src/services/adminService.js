import api from "./api";

export const adminService = {
  getUsers: (params = {}) => api.get("/admin/users", { params }).then((res) => res.data),
  updateUserStatus: (id, isActive) =>
    api.put(`/admin/users/${id}/status`, { isActive }).then((res) => res.data),

  getProperties: (params = {}) => api.get("/admin/properties", { params }).then((res) => res.data),
  toggleVerifyProperty: (id) => api.put(`/admin/properties/${id}/verify`).then((res) => res.data),

  getReviews: (params = {}) => api.get("/admin/reviews", { params }).then((res) => res.data),
  deleteReview: (id) => api.delete(`/admin/reviews/${id}`).then((res) => res.data),
  unhideReview: (id) => api.put(`/admin/reviews/${id}/unhide`).then((res) => res.data),
};
