import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthModal } from './components/auth/AuthModal';
import { Navbar } from './components/layout/Navbar';
import { AuthProvider } from './contexts/AuthContext';
import { AdminPage } from './pages/AdminPage';
import { DashboardPage } from './pages/DashboardPage';
import { GroupChatPage } from './pages/GroupChatPage';
import { HomeMapPage } from './pages/HomeMapPage';
import { SpotDetailPage } from './pages/SpotDetailPage';
import { SpotListPage } from './pages/SpotListPage';
import { SubmitSpotPage } from './pages/SubmitSpotPage';
import { AdminRoute } from './routes/AdminRoute';
import { ProtectedRoute } from './routes/ProtectedRoute';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  const [authModalOpen, setAuthModalOpen] = useState(false);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <div className="min-h-screen bg-slate-50 text-slate-900">
            <Navbar onOpenAuthModal={() => setAuthModalOpen(true)} />

            <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
              <Routes>
                <Route path="/" element={<HomeMapPage />} />
                <Route path="/spots" element={<SpotListPage />} />
                <Route path="/spots/:id" element={<SpotDetailPage />} />
                <Route
                  path="/submit"
                  element={
                    <ProtectedRoute>
                      <SubmitSpotPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/groups"
                  element={
                    <ProtectedRoute>
                      <GroupChatPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <AdminPage />
                    </AdminRoute>
                  }
                />
              </Routes>
            </main>

            <AuthModal
              open={authModalOpen}
              onClose={() => setAuthModalOpen(false)}
            />
            <ToastContainer position="bottom-right" autoClose={3000} />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
