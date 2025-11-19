import { create } from "zustand";
import { persist } from "zustand/middleware";
import api, { setAuthToken } from "../lib/api";

export type UserRole = "SYS_ADMIN" | "PROPERTY_ADMIN";

export interface UserSession {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  companyId?: string | null;
  companyName?: string | null;
}

export interface AuthState {
  user?: UserSession;
  accessToken?: string;
  refreshToken?: string;
  isAuthenticating: boolean;
  login: (payload: { username: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: undefined,
      accessToken: undefined,
      refreshToken: undefined,
      isAuthenticating: false,
      login: async (payload) => {
        set({ isAuthenticating: true });
        try {
          const { data } = await api.post("/auth/login", payload);
          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            isAuthenticating: false
          });
          setAuthToken(data.accessToken);
        } catch (error) {
          set({ isAuthenticating: false });
          throw error;
        }
      },
      logout: async () => {
        const refreshToken = get().refreshToken;
        if (refreshToken) {
          try {
            await api.post("/auth/logout", { refreshToken });
          } catch {
            // ignore
          }
        }
        set({
          user: undefined,
          accessToken: undefined,
          refreshToken: undefined
        });
        setAuthToken(undefined);
      }
    }),
    {
      name: "auth-store",
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.accessToken) {
          setAuthToken(state.accessToken);
        }
      }
    }
  )
);

export type AuthStore = ReturnType<typeof useAuthStore>;
