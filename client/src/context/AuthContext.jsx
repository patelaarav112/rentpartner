import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [savedCount, setSavedCount] = useState(0);

  const refreshSession = useCallback(async () => {
    try {
      const data = await api('/auth/me');
      setUser(data.user || null);
      setUnreadCount(data.unreadCount || 0);
      setSavedCount(data.savedCount || 0);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (email, password) => {
    const data = await api('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setUser(data.user);
    setUnreadCount(data.unreadCount || 0);
    setSavedCount(data.savedCount || 0);
    return data.user;
  };

  const register = async (payload) => {
    const data = await api('/auth/register', {
      method: 'POST',
      body: payload,
    });
    setUser(data.user);
    setUnreadCount(0);
    setSavedCount(0);
    return data.user;
  };

  const logout = async () => {
    await api('/auth/logout', { method: 'POST' });
    setUser(null);
    setUnreadCount(0);
    setSavedCount(0);
  };

  const updateProfile = async (payload) => {
    const data = await api('/auth/profile', {
      method: 'PATCH',
      body: payload,
    });
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadCount,
        setUnreadCount,
        savedCount,
        setSavedCount,
        login,
        register,
        logout,
        updateProfile,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
