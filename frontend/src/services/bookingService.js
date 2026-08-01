import api from "./api";

export const bookingService = {
  create: (data) => api.post("/booking", data).then((res) => res.data),

  getMyBookings: () => api.get("/booking/my-bookings").then((res) => res.data),

  getOwnerBookings: () => api.get("/booking/owner/received").then((res) => res.data),

  updateStatus: (id, status) => api.put(`/booking/${id}/status`, { status }).then((res) => res.data),

  cancel: (id) => api.put(`/booking/${id}/cancel`).then((res) => res.data),
};
