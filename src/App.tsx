import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthModal } from './components/auth/AuthModal';
import { Navbar } from './components/layout/Navbar';
import { useAuth } from './hooks/useAuth';
import { GroupChatPage } from './pages/GroupChatPage';
import { HomeMapPage } from './pages/HomeMapPage';
import { ProfileLogPage } from './pages/ProfileLogPage';

export default function App() {
  const auth = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <Navbar auth={auth} onOpenAuthModal={() => setAuthModalOpen(true)} />

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <Routes>
            <Route path="/" element={<HomeMapPage />} />
            <Route
              path="/groups"
              element={
                <GroupChatPage
                  auth={auth}
                  onOpenAuthModal={() => setAuthModalOpen(true)}
                />
              }
            />
            <Route
              path="/profile"
              element={
                <ProfileLogPage
                  auth={auth}
                  onOpenAuthModal={() => setAuthModalOpen(true)}
                />
              }
            />
          </Routes>
        </main>

        <AuthModal
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          auth={auth}
        />
      </div>
    </BrowserRouter>
  );
}
