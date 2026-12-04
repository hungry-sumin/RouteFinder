import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        관리자 권한을 확인하는 중입니다...
      </div>
    );
  }

  if (!user || user.userType !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
