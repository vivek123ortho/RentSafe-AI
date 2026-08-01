import api from "./api";

export const aiHistoryService = {
  getMyScamAlerts: () => api.get("/ai-history/my-scam-alerts").then((res) => res.data),
};
