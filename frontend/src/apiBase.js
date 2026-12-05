export const API_BASE = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/+$/, "")
  : import.meta.env.PROD
    ? "https://smart-link-management-platform-2.onrender.com"
    : "http://localhost:5000";