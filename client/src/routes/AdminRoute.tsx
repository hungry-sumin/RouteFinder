import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-[var(--rf-text-muted)]">
        관리자 권한을 확인하는 중입니다...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (user.userType !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
