import React, { createContext, useContext, useState, useCallback } from 'react';
import { apiRequest } from '../api/client.ts';
import {
  getSavedDemoSession,
  resetDemoDatabase,
  saveDemoSession,
} from '../services/localStore.ts';
import type { User } from '../types/index.ts';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: Record<string, unknown>) => Promise<{ user: User; message: string }>;
  refreshUser: () => Promise<User | null>;
  logout: () => void;
  resetDemoData: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const initialSession = getSavedDemoSession();
  const [token, setToken] = useState<string | null>(initialSession?.token || null);
  const [user, setUser] = useState<User | null>(initialSession?.user || null);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setToken(res.token);
    setUser(res.user);
    saveDemoSession(res.token);
    return res.user;
  }, []);

  const register = useCallback(
    async (payload: Record<string, unknown>): Promise<{ user: User; message: string }> => {
      const res = await apiRequest<{ token: string; user: User; message: string }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: payload,
        }
      );
      setToken(res.token);
      setUser(res.user);
      saveDemoSession(res.token);
      return { user: res.user, message: res.message };
    },
    []
  );

  const refreshUser = useCallback(async (): Promise<User | null> => {
    if (!token) return null;
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/me', { token });
      setUser(res.user);
      return res.user;
    } catch {
      setToken(null);
      setUser(null);
      saveDemoSession(null);
      return null;
    }
  }, [token]);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    saveDemoSession(null);
  }, []);

  const resetDemoData = useCallback(() => {
    resetDemoDatabase();
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, token, login, register, refreshUser, logout, resetDemoData }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
