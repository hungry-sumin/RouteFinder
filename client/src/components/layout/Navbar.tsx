import {
  Compass,
  List,
  LogIn,
  LogOut,
  MapPin,
  MessageSquare,
  Mountain,
  PlusCircle,
  ShieldCheck,
  User,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export function Navbar({ onOpenAuthModal }: { onOpenAuthModal: () => void }) {
  const { user, signOut } = useAuth();

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-teal-700 text-white'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <NavLink to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
            <Mountain className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            Routefinder
          </span>
        </NavLink>

        <nav className="flex flex-wrap items-center gap-1">
          <NavLink to="/" end className={navClass}>
            <MapPin className="h-4 w-4" />
            <span>지도</span>
          </NavLink>
          <NavLink to="/spots" className={navClass}>
            <List className="h-4 w-4" />
            <span>목록</span>
          </NavLink>
          {user && (
            <>
              <NavLink to="/submit" className={navClass}>
                <PlusCircle className="h-4 w-4" />
                <span>제보</span>
              </NavLink>
              <NavLink to="/groups" className={navClass}>
                <MessageSquare className="h-4 w-4" />
                <span>그룹채팅</span>
              </NavLink>
              <NavLink to="/dashboard" className={navClass}>
                <Compass className="h-4 w-4" />
                <span>마이/기록</span>
              </NavLink>
            </>
          )}
          {user?.userType === 'admin' && (
            <NavLink to="/admin" className={navClass}>
              <ShieldCheck className="h-4 w-4" />
              <span>관리자</span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 md:inline-flex">
                <User className="h-3.5 w-3.5 text-teal-700" />
                {user.name}
              </span>
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>로그아웃</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>이메일 로그인</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
