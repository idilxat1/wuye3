import axios from "axios";
import { useAuthStore } from "../stores/auth";
import { fetch as tauriFetch, Body, ResponseType } from "@tauri-apps/api/http";

const isDesktop =
  typeof window !== "undefined" && Boolean(window.__TAURI_IPC__);

// Create custom axios adapter for Tauri
const tauriAdapter = async (config: any) => {
  
  const url = config.baseURL + config.url;
  const method = (config.method || 'get').toUpperCase() as any;
  
  try {
    const response = await tauriFetch(url, {
      method,
      headers: config.headers || {},
      body: config.data ? Body.text(typeof config.data === 'string' ? config.data : JSON.stringify(config.data)) : undefined,
      responseType: ResponseType.Text
    });
    
    // Parse response data
    let data = response.data;
    if (typeof data === 'string' && config.headers?.['Accept']?.includes('application/json')) {
      try {
        data = JSON.parse(data);
      } catch (e) {
        // Keep as string if parse fails
      }
    }
    
    return {
      data,
      status: response.status,
      statusText: response.ok ? 'OK' : 'Error',
      headers: response.headers,
      config,
      request: {}
    };
  } catch (error: any) {
    throw {
      message: error.message || 'Network Error',
      response: {
        status: error.status || 0,
        data: error.data
      },
      config
    };
  }
};

const api = axios.create({
  baseURL: isDesktop ? "http://127.0.0.1:4000/api/v1" : "/api/v1",
  adapter: isDesktop ? tauriAdapter : undefined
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
