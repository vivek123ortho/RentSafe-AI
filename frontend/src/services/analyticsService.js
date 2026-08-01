import api from "./api";

export const analyticsService = {
  getOwnerAnalytics: () => api.get("/analytics/owner").then((res) => res.data),
  getAdminAnalytics: () => api.get("/analytics/admin").then((res) => res.data),
};
