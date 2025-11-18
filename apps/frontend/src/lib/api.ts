import axios from "axios";
import { useAuthStore } from "../stores/auth";

const isDesktop =
  typeof window !== "undefined" && Boolean(window.__TAURI_IPC__);

const api = axios.create({
  baseURL: isDesktop ? "http://127.0.0.1:4000/api/v1" : "/api/v1"
});

export const setAuthToken = (token?: string) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
};

let isHandlingUnauthorized = false;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    if (status === 401 && !isHandlingUnauthorized) {
      isHandlingUnauthorized = true;
      try {
        const { logout } = useAuthStore.getState();
        await logout();
      } catch {
        // ignore logout errors
      } finally {
        isHandlingUnauthorized = false;
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
