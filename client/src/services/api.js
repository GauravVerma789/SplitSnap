import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5100",
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach the logged-in user's token
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("splitsnap-token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;