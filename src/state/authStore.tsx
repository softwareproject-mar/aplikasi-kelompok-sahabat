import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from "react";
import * as authService from "../services/authService";
import { createIdleTimeout } from "../services/idleTimeoutService";

interface AuthUser {
  name?: string;
  email?: string;
  role?: string;
  /** Nomor anggota (backend: no_agt); dipakai untuk scope data role user. */
  no_agt?: string | null;
  [key: string]: unknown;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  registerSessionExpiredHandler: (fn: () => void) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() =>
    window.localStorage.getItem("auth_token")
  );
  const [loading, setLoading] = useState(false);
  const sessionExpiredHandlerRef = useRef<(() => void) | null>(null);
  const idleServiceRef = useRef<ReturnType<typeof createIdleTimeout> | null>(null);

  const isAuthenticated = !!token;

  const registerSessionExpiredHandler = useCallback((fn: () => void) => {
    sessionExpiredHandlerRef.current = fn;
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const me = await authService.me<AuthUser>();
      setUser(me);
    } catch (error) {
      console.error("[Auth] Failed to refresh user", error);
      setUser(null);
      setToken(null);
      window.localStorage.removeItem("auth_token");
    }
  }, [token]);

  useEffect(() => {
    if (token && !user) {
      void refreshUser();
    }
  }, [token, user, refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await authService.login({ email, password });
      const nextToken =
        (response as any).token ||
        (response as any).access_token ||
        (response as any).data?.token ||
        null;

      if (!nextToken) {
        throw new Error("Token tidak ditemukan pada response login.");
      }

      window.localStorage.setItem("auth_token", String(nextToken));
      setToken(String(nextToken));

      if (response.user) {
        setUser(response.user as AuthUser);
      } else {
        await refreshUser();
      }
    } finally {
      setLoading(false);
    }
  }, [refreshUser]);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.warn("[Auth] Logout API failed, clearing local state anyway.", error);
    } finally {
      setUser(null);
      setToken(null);
      window.localStorage.removeItem("auth_token");
    }
  }, []);

  useEffect(() => {
    const service = createIdleTimeout({
      timeoutMs: 5 * 60 * 1000,
      onTimeout: () => {
        void logout();
        sessionExpiredHandlerRef.current?.();
      },
    });
    idleServiceRef.current = service;
    return () => {
      service.stop();
      idleServiceRef.current = null;
    };
  }, [logout]);

  useEffect(() => {
    if (isAuthenticated) {
      idleServiceRef.current?.start();
    } else {
      idleServiceRef.current?.stop();
    }
  }, [isAuthenticated]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated,
      loading,
      login,
      logout,
      refreshUser,
      registerSessionExpiredHandler,
    }),
    [user, token, isAuthenticated, loading, login, logout, refreshUser, registerSessionExpiredHandler]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

