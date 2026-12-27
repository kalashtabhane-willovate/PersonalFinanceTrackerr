import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('obsidian_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('obsidian_token'));
  const [loading, setLoading] = useState(Boolean(token));
  const [hideBalances, setHideBalances] = useState(false);

  const now = new Date();
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const [toast, setToast] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  const triggerRefresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then((res) => {
        setUser(res.data);
        setHideBalances(Boolean(res.data.hideBalancesDefault));
        localStorage.setItem('obsidian_user', JSON.stringify(res.data));
      })
      .catch(() => {
        localStorage.removeItem('obsidian_token');
        localStorage.removeItem('obsidian_user');
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const login = async (email, password) => {
    const res = await authApi.login({ email, password });
    localStorage.setItem('obsidian_token', res.data.token);
    localStorage.setItem('obsidian_user', JSON.stringify(res.data.user));
    setToken(res.data.token);
    setUser(res.data.user);
    setHideBalances(Boolean(res.data.user.hideBalancesDefault));
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await authApi.register(payload);
    localStorage.setItem('obsidian_token', res.data.token);
    localStorage.setItem('obsidian_user', JSON.stringify(res.data.user));
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('obsidian_token');
    localStorage.removeItem('obsidian_user');
    setToken(null);
    setUser(null);
  };

  const updateUserState = (updated) => {
    setUser(updated);
    localStorage.setItem('obsidian_user', JSON.stringify(updated));
  };

  const shiftMonth = (delta) => {
    setPeriod((p) => {
      const d = new Date(p.year, p.month - 1 + delta, 1);
      return { month: d.getMonth() + 1, year: d.getFullYear() };
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        currency: user?.currency || 'USD',
        hideBalances,
        setHideBalances,
        period,
        setPeriod,
        shiftMonth,
        login,
        register,
        logout,
        updateUserState,
        toast,
        notify,
        refreshKey,
        triggerRefresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
