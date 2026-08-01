import api from "./api";

export const favoriteService = {
  getAll: () => api.get("/favorite").then((res) => res.data),
  getIds: () => api.get("/favorite/ids").then((res) => res.data),
  toggle: (propertyId) => api.put(`/favorite/${propertyId}`).then((res) => res.data),
};
