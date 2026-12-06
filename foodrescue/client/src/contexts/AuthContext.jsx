import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { fetchCurrentAccount, loginAccount, signupAccount } from '../lib/dataService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return null;
    try {
      const current = await fetchCurrentAccount(token);
      setUser(current);
      return current;
    } catch {
      return null;
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchCurrentAccount(token)
        .then(current => { setUser(current); setLoading(false); })
        .catch(() => { logout(); setLoading(false); });
    } else {
      setLoading(false);
    }
  }, [token, logout]);

  async function login(email, password) {
    const data = await loginAccount(email, password);
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  }

  async function signup(name, email, password, phone) {
    const data = await signupAccount(name, email, password, phone);
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  }

  function authFetch(url, options = {}) {
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signup, logout, refreshUser, authFetch }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
