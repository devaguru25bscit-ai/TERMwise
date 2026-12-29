import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch, setStoredToken, getStoredToken } from '../lib/api';

export interface User {
  id: string;
  email: string;
  role: 'student' | 'admin';
  email_verified: boolean;
  full_name: string;
  bio: string;
  institution: string;
  learning_goal: string;
  preferred_level: 'beginner' | 'intermediate' | 'advanced';
  avatar_initials: string;
  streak_days: number;
  total_study_minutes: number;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    institution?: string;
    preferredLevel?: 'beginner' | 'intermediate' | 'advanced';
  }) => Promise<{ user: User; verificationPreviewToken?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  login: async () => { throw new Error('Not initialized'); },
  register: async () => { throw new Error('Not initialized'); },
  logout: async () => {},
  refreshUser: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiFetch<{ user: User }>('/auth/me');
      setUser(res.data.user);
    } catch {
      setUser(null);
      setStoredToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (getStoredToken()) {
      refreshUser();
    } else {
      // Check cookie session silently
      refreshUser();
    }
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload: {
    fullName: string;
    email: string;
    password: string;
    institution?: string;
    preferredLevel?: 'beginner' | 'intermediate' | 'advanced';
  }) => {
    const res = await apiFetch<{ user: User; token: string; verificationPreviewToken?: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(res.data.token);
    setUser(res.data.user);
    return { user: res.data.user, verificationPreviewToken: res.data.verificationPreviewToken };
  };

  const logout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore logout error
    }
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
