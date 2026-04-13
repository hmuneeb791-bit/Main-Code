import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

const api = axios.create({ baseURL: API_URL });

// Inject JWT token on every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-logout on 401
api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  signup: (data: { email: string; username: string; password: string }) =>
    api.post("/auth/signup", data),
  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data),
  me: () => api.get("/auth/me"),
};

// ─── News ─────────────────────────────────────────────────────────────────────
export const newsAPI = {
  search: (topic: string, num_results: number) =>
    api.post("/news/search", { topic, num_results }),
  history: () => api.get("/news/history"),
};

// ─── Content ─────────────────────────────────────────────────────────────────
export const contentAPI = {
  generateImage: (prompt: string) => api.post("/content/image", { prompt }),
  generateCaption: (topic: string, article_snippet?: string, platform?: string) =>
    api.post("/content/caption", { topic, article_snippet, platform }),
  fullPost: (data: { topic: string; article_snippet?: string; source_url?: string; platform: string }) =>
    api.post("/content/full-post", data),
  toDraft: (image_url: string, caption: string, platform?: string, source_url?: string) =>
    api.post(`/content/to-draft?image_url=${encodeURIComponent(image_url)}&caption=${encodeURIComponent(caption)}&platform=${platform || "instagram"}&source_url=${source_url ? encodeURIComponent(source_url) : ""}`),
};

// ─── Caption Master ───────────────────────────────────────────────────────────
export const captionAPI = {
  analyze: (media_urls: string[], platform?: string) =>
    api.post("/caption/analyze", { media_urls, platform }),
  upload: (files: File[]) => {
    const fd = new FormData();
    files.forEach((f) => fd.append("files", f));
    return api.post("/caption/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
  },
  toDraft: (image_url: string, caption: string, platform?: string) =>
    api.post(`/caption/to-draft?image_url=${encodeURIComponent(image_url)}&caption=${encodeURIComponent(caption)}&platform=${platform || "instagram"}`),
};

// ─── Studio ───────────────────────────────────────────────────────────────────
export const studioAPI = {
  generate: (prompt: string, logo_urls?: string[], style?: string) =>
    api.post("/studio/generate", { prompt, logo_urls, style }),
  uploadLogos: (files: File[]) => {
    const fd = new FormData();
    files.forEach((f) => fd.append("files", f));
    return api.post("/studio/upload-logo", fd, { headers: { "Content-Type": "multipart/form-data" } });
  },
  toDraft: (image_url: string, caption?: string, platform?: string) =>
    api.post(`/studio/to-draft?image_url=${encodeURIComponent(image_url)}&caption=${caption ? encodeURIComponent(caption) : ""}&platform=${platform || "instagram"}`),
};

// ─── Drafts ───────────────────────────────────────────────────────────────────
export const draftsAPI = {
  list: (status?: string) => api.get("/drafts", { params: status ? { status } : {} }),
  stats: () => api.get("/drafts/stats"),
  get: (id: number) => api.get(`/drafts/${id}`),
  create: (data: object) => api.post("/drafts", data),
  update: (id: number, data: object) => api.patch(`/drafts/${id}`, data),
  delete: (id: number) => api.delete(`/drafts/${id}`),
  publishNow: (id: number) => api.post(`/drafts/${id}/publish`),
  schedule: (id: number, scheduled_at: string, platform?: string) =>
    api.post(`/drafts/${id}/schedule`, { scheduled_at, platform }),
  aiSchedule: (id: number) => api.post(`/drafts/${id}/ai-schedule`),
  repost: (id: number) => api.post(`/drafts/${id}/repost`),
  history: () => api.get("/drafts/logs/history"),
};

// ─── Settings ─────────────────────────────────────────────────────────────────
export const settingsAPI = {
  getKeys: () => api.get("/settings/keys"),
  upsertKey: (service: string, key: string) => api.put("/settings/keys", { service, key }),
  deleteKey: (service: string) => api.delete(`/settings/keys/${service}`),
  updateProfile: (data: { username?: string; email?: string; password?: string }) =>
    api.put("/settings/profile", data),
  deleteAccount: () => api.delete("/settings/account"),
};
