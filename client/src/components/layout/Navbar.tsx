import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogIn, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[var(--rf-accent)] text-[#1d201d] font-semibold'
        : 'text-[var(--rf-text-on-dark)]/85 hover:bg-white/10 hover:text-[var(--rf-text-on-dark)]'
    }`;

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header
      className="sticky top-0 z-30 border-b-[1.5px] border-[var(--rf-border)]"
      style={{ backgroundColor: 'var(--rf-header-bg)' }}
    >
      <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="rf-brand-font text-xl font-bold tracking-tight transition-opacity hover:opacity-90 sm:text-2xl"
          style={{ color: 'var(--rf-accent)' }}
        >
          Routefinder
        </Link>

        <nav className="flex flex-wrap items-center gap-1 sm:gap-2">
          <NavLink to="/spots" className={navLinkClass}>
            암장 목록
          </NavLink>
          <NavLink to="/community" className={navLinkClass}>
            커뮤니티
          </NavLink>
          <NavLink to="/dashboard" className={navLinkClass}>
            내 등반
          </NavLink>
          {user?.userType === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>관리자</span>
              </span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <div
                className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-[#1d201d]"
                style={{ backgroundColor: 'var(--rf-accent)' }}
                title={`${user.name} (${user.email})`}
              >
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium text-[var(--rf-text-on-dark)] transition-colors hover:bg-white/10"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>로그아웃</span>
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-[#1d201d] transition-colors"
              style={{ backgroundColor: 'var(--rf-accent)' }}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>로그인</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
