import axios from "axios";

const getDefaultApiUrl = () => {
  const pathname = window.location.pathname;
  const parts = pathname.split("/").filter(Boolean);
  const contextPath = parts.length > 0 ? `/${parts[0]}` : "";
  return `${contextPath}/api`;
};

const API_URL = import.meta.env.VITE_API_URL || getDefaultApiUrl();

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;