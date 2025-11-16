import axios from "axios";
import { useAuthStore } from "../stores/auth";

const api = axios.create({
  baseURL: "/api/v1"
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
