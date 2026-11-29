import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient, ensureCsrfToken } from '@/api/client';
import type { User } from '@/types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isStaff: boolean;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: { email: string; password: string; first_name: string; last_name?: string; phone?: string }) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const refreshUser = useCallback(async () => {
    try {
      await ensureCsrfToken();
      const res = await apiClient.get('/auth/me');
      setUser(res.data?.data?.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await apiClient.post('/auth/login', { email, password });
    const loggedInUser = res.data.data.user as User;
    setUser(loggedInUser);
    queryClient.invalidateQueries();
    return loggedInUser;
  };

  const register = async (payload: { email: string; password: string; first_name: string; last_name?: string; phone?: string }) => {
    const res = await apiClient.post('/auth/register', payload);
    const registeredUser = res.data.data.user as User;
    setUser(registeredUser);
    queryClient.invalidateQueries();
    return registeredUser;
  };

  const logout = async () => {
    await apiClient.post('/auth/logout');
    setUser(null);
    queryClient.clear();
  };

  const isStaff = Boolean(user && ['SUPER_ADMIN', 'ADMIN', 'INVENTORY_MANAGER'].includes(user.primary_role));

  return (
    <AuthContext.Provider value={{ user, loading, isStaff, refreshUser, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
