import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { AuthUser } from "../types";
import {
  fetchCurrentSession,
  loginUser,
  registerUser,
  logoutUser,
  getAuthToken,
  SESSION_EXPIRED_EVENT,
} from "../api";

const ONE_HOUR_MS = 60 * 60 * 1000;

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  isAdmin: boolean;
  isAuthenticated: boolean;
  sessionExpired: boolean;
  login: (credentials: { email?: string; username?: string; identifier?: string; password: string }) => Promise<AuthUser>;
  register: (data: { username: string; email: string; password: string; name?: string; displayName?: string }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateLocalUser: (data: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const performAutoLogout = useCallback(async () => {
    setSessionExpired(true);
    setSessionExpiresAt(null);
    setUser(null);
    try {
      await logoutUser();
    } catch {
      // logoutUser already clears local auth token in finally
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setSessionExpiresAt(null);
      setLoading(false);
      return;
    }
    try {
      const session = await fetchCurrentSession();
      setUser(session.user);
      setSessionExpiresAt(session.expiresAt || new Date(Date.now() + ONE_HOUR_MS).toISOString());
      setSessionExpired(false);
    } catch (err) {
      console.warn("Session check failed or expired:", err);
      setUser(null);
      setSessionExpiresAt(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleSessionExpiredEvent = () => {
      setUser(null);
      setSessionExpiresAt(null);
      setSessionExpired(true);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpiredEvent);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpiredEvent);
  }, []);

  useEffect(() => {
    if (!user || !sessionExpiresAt) return;
    const expiryMs = new Date(sessionExpiresAt).getTime();
    if (!Number.isFinite(expiryMs)) return;

    const checkExpiry = () => {
      if (Date.now() >= expiryMs) {
        void performAutoLogout();
        return true;
      }
      return false;
    };

    if (checkExpiry()) return;

    const remainingMs = expiryMs - Date.now();
    const timeoutId = window.setTimeout(() => {
      void performAutoLogout();
    }, remainingMs);

    const intervalId = window.setInterval(() => {
      checkExpiry();
    }, 30_000);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        checkExpiry();
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [user, sessionExpiresAt, performAutoLogout]);

  const login = async (credentials: { email?: string; username?: string; identifier?: string; password: string }): Promise<AuthUser> => {
    const res = await loginUser(credentials);
    setUser(res.user);
    setSessionExpiresAt(res.expiresAt || new Date(Date.now() + ONE_HOUR_MS).toISOString());
    setSessionExpired(false);
    return res.user;
  };

  const register = async (data: { username: string; email: string; password: string; name?: string; displayName?: string }): Promise<AuthUser> => {
    const res = await registerUser(data);
    setUser(res.user);
    setSessionExpiresAt(res.expiresAt || new Date(Date.now() + ONE_HOUR_MS).toISOString());
    setSessionExpired(false);
    return res.user;
  };

  const logout = async (): Promise<void> => {
    setSessionExpired(false);
    setSessionExpiresAt(null);
    try {
      await logoutUser();
    } finally {
      setUser(null);
    }
  };

  const updateLocalUser = (updated: Partial<AuthUser>) => {
    setUser((prev) => (prev ? { ...prev, ...updated } : null));
  };

  const isAdmin = user?.role === "admin";
  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin,
        isAuthenticated,
        sessionExpired,
        login,
        register,
        logout,
        refreshUser,
        updateLocalUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
