import { Compass, LogIn, LogOut, MapPin, MessageSquare, Mountain, User } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import type { AuthState } from '../../hooks/useAuth';

interface NavbarProps {
  auth: AuthState;
  onOpenAuthModal: () => void;
}

export function Navbar({ auth, onOpenAuthModal }: NavbarProps) {
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-teal-700 text-white'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <NavLink to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
            <Mountain className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Routefinder
            </span>
            <span className="ml-2 hidden text-xs text-slate-500 sm:inline">
              루트파인더
            </span>
          </div>
        </NavLink>

        <nav className="flex items-center gap-1 sm:gap-2">
          <NavLink to="/" end className={navLinkClass}>
            <MapPin className="h-4 w-4" />
            <span>등반지 지도</span>
          </NavLink>
          <NavLink to="/groups" className={navLinkClass}>
            <MessageSquare className="h-4 w-4" />
            <span>그룹 채팅</span>
          </NavLink>
          <NavLink to="/profile" className={navLinkClass}>
            <Compass className="h-4 w-4" />
            <span>등반 기록</span>
          </NavLink>
        </nav>

        <div className="flex items-center gap-2">
          {auth.user ? (
            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 md:inline-flex">
                <User className="h-3.5 w-3.5 text-teal-700" />
                {auth.profile?.nickname ?? auth.user.email}
              </span>
              <button
                type="button"
                onClick={() => void auth.signOut()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>로그아웃</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>로그인</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
