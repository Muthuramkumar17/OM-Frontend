/**
 * @file AuthContext.jsx
 * @description JWT session restore, login, and logout.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { APP } from "../constants/Content.js";
import { getMe, login as loginRequest, setUnauthorizedHandler } from "../services/api.js";
import { getPermissionHomeRoute } from "../constants/routes.js";


const AuthContext = createContext(null);

/** Provides the authenticated user and session actions. */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isReady, setIsReady] = useState(false);

  const logout = useCallback(() => {
    localStorage.removeItem(APP.TOKEN_KEY);
    setUser(null);
    window.history.replaceState({}, "", "/login");
  }, []);

  const restore = useCallback(async (signal) => {
    const token = localStorage.getItem(APP.TOKEN_KEY);
    if (!token) {
      setIsReady(true);
      return;
    }
    try {
      const me = await getMe({ signal });
      if (signal?.aborted) return;
      if (!me?.roleId?._id) {
        localStorage.removeItem(APP.TOKEN_KEY);
        setUser(null);
        return;
      }
      setUser(me);
    } catch (err) {
      if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED" || signal?.aborted) {
        return;
      }
      if (err?.response?.status === 401) {
        localStorage.removeItem(APP.TOKEN_KEY);
        setUser(null);
      }
    } finally {
      if (!signal?.aborted) {
        setIsReady(true);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    restore(controller.signal);
    return () => controller.abort();
  }, [restore]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = async (email, password) => {
    const result = await loginRequest(email, password);
    localStorage.setItem(APP.TOKEN_KEY, result.token);
    setUser(result.user);
    return result.user;
  };

  const value = useMemo(
    () => ({
      user,
      role: user?.roleId || null,
      permissions: user?.roleId?.permissions || {},
      token: localStorage.getItem(APP.TOKEN_KEY),
      isReady,
      isAuthenticated: Boolean(user),
      login,
      logout,
      homeRoute: getPermissionHomeRoute(user?.roleId?.permissions),
    }),
    [user, isReady, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/** Reads auth state. */
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

export default AuthProvider;
