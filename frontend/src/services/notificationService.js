import api from "./api";

export const notificationService = {
  getAll: (params = {}) => api.get("/notification", { params }).then((res) => res.data),

  markAsRead: (id) => api.put(`/notification/${id}/read`).then((res) => res.data),

  markAllAsRead: () => api.put("/notification/read-all").then((res) => res.data),
};
