import React from 'react';
import { Navigate } from 'react-router-dom';
import { Spinner } from '@/components/ui/Primitives';
import { useAuth } from '@/contexts/AuthContext';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner label="Checking session..." />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export function RequireStaff({ children }: { children: React.ReactNode }) {
  const { user, loading, isStaff } = useAuth();
  if (loading) return <Spinner label="Verifying permissions..." />;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (!isStaff) return <Navigate to="/" replace />;
  return <>{children}</>;
}
