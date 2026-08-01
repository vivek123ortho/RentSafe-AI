import api from "./api";

export const aiService = {
  scamDetection: (data) => api.post("/ai/scam-detection", data).then((res) => res.data),

  pricePrediction: (data) => api.post("/ai/price-prediction", data).then((res) => res.data),

  reviewSummary: (reviews) => api.post("/ai/review-summary", { reviews }).then((res) => res.data),

  areaGuide: (data) => api.post("/ai/area-guide", data).then((res) => res.data),

  chatbot: (message, history, propertyContext) =>
    api.post("/ai/chatbot", { message, history, propertyContext }).then((res) => res.data),

  // Accepts raw File objects (pre-upload) for immediate feedback before publishing
  analyzeImageFiles: (files) => {
    const formData = new FormData();
    files.forEach((file) => formData.append("images", file));
    return api
      .post("/ai/image-analysis", formData, { headers: { "Content-Type": "multipart/form-data" } })
      .then((res) => res.data);
  },

  // Analyzes already-published Cloudinary image URLs
  analyzeImageUrls: (imageUrls) =>
    api.post("/ai/image-analysis", { imageUrls }).then((res) => res.data),
};
