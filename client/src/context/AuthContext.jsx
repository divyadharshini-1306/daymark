import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../lib/api';
import { useTheme } from './ThemeContext';

const AuthContext = createContext({
  user: null,
  sessionId: null,
  loading: true,
  isAuthenticated: false,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
  setUser: () => {},
});

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const applyUser = useCallback(
    (nextUser, nextSessionId) => {
      setUserState(nextUser || null);
      if (nextSessionId !== undefined) setSessionId(nextSessionId);
      const prefTheme = nextUser?.preferences?.theme;
      if (prefTheme === 'light' || prefTheme === 'dark') {
        setTheme(prefTheme);
      }
    },
    [setTheme]
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      applyUser(res.data.data.user, res.data.data.sessionId);
      return res.data.data.user;
    } catch {
      try {
        const refRes = await api.post('/auth/refresh');
        applyUser(refRes.data.data.user, refRes.data.data.sessionId);
        return refRes.data.data.user;
      } catch {
        applyUser(null, null);
        return null;
      }
    }
  }, [applyUser]);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshUser();
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshUser]);

  const login = useCallback(
    async (payload) => {
      const res = await api.post('/auth/login', payload);
      if (res.data.data?.requiresTwoFactor) {
        return { requiresTwoFactor: true };
      }
      applyUser(res.data.data.user, res.data.data.sessionId);
      return { requiresTwoFactor: false, user: res.data.data.user };
    },
    [applyUser]
  );

  const register = useCallback(
    async (payload) => {
      const res = await api.post('/auth/register', payload);
      applyUser(res.data.data.user, res.data.data.sessionId);
      return res.data.data;
    },
    [applyUser]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local session regardless
    }
    applyUser(null, null);
  }, [applyUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        sessionId,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
        setUser: applyUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
