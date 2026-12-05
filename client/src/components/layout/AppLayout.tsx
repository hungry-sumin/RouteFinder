import { Outlet, useLocation } from 'react-router-dom';
import { MessengerPanel } from '../chat/MessengerPanel';
import { Navbar } from './Navbar';

const ROUTE_TITLES: Array<{ prefix: string; title: string }> = [
  { prefix: '/spots', title: '암장 목록' },
  { prefix: '/community', title: '커뮤니티' },
  { prefix: '/dashboard', title: '내 등반' },
  { prefix: '/admin', title: '관리자' },
  { prefix: '/login', title: '로그인' },
  { prefix: '/signup', title: '회원가입' },
];

function resolvePanelTitle(pathname: string): string {
  if (pathname === '/') return 'Routefinder';
  const matched = ROUTE_TITLES.find((entry) =>
    pathname.startsWith(entry.prefix),
  );
  return matched?.title ?? 'Routefinder';
}

export function AppLayout() {
  const { pathname } = useLocation();
  const panelTitle = resolvePanelTitle(pathname);

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: 'var(--rf-bg)', color: 'var(--rf-text)' }}
    >
      <Navbar />

      <main className="mx-auto grid max-w-[1380px] grid-cols-1 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_350px]">
        <section className="rf-panel flex min-h-[540px] flex-col lg:min-h-[calc(100vh-104px)]">
          <div className="rf-panel-header px-5 py-3 text-center text-sm font-semibold tracking-wide">
            {panelTitle}
          </div>
          <div className="flex-1 p-5 sm:p-6">
            <Outlet />
          </div>
        </section>

        <MessengerPanel />
      </main>
    </div>
  );
}
