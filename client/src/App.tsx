import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AppLayout } from './components/layout/AppLayout';
import { AuthProvider } from './contexts/AuthContext';
import { MessengerProvider } from './contexts/MessengerContext';
import { AdminPage } from './pages/AdminPage';
import { CommunityDetailPage } from './pages/CommunityDetailPage';
import { CommunityNewPage } from './pages/CommunityNewPage';
import { CommunityPage } from './pages/CommunityPage';
import { DashboardLogNewPage } from './pages/DashboardLogNewPage';
import { DashboardPage } from './pages/DashboardPage';
import { DashboardSettingsPage } from './pages/DashboardSettingsPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { SpotsPage } from './pages/SpotsPage';
import { SpotDetailPage } from './pages/SpotDetailPage';
import { SubmitSpotPage } from './pages/SubmitSpotPage';
import { UserProfilePage } from './pages/UserProfilePage';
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
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MessengerProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<AppLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/spots" element={<SpotsPage />} />
                <Route
                  path="/spots/new"
                  element={
                    <ProtectedRoute>
                      <SubmitSpotPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/spots/:id" element={<SpotDetailPage />} />
                <Route path="/community" element={<CommunityPage />} />
                <Route
                  path="/community/new"
                  element={
                    <ProtectedRoute>
                      <CommunityNewPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/community/:id" element={<CommunityDetailPage />} />
                <Route path="/users/:userId" element={<UserProfilePage />} />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard/logs/new"
                  element={
                    <ProtectedRoute>
                      <DashboardLogNewPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard/settings"
                  element={
                    <ProtectedRoute>
                      <DashboardSettingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard/submissions/new"
                  element={
                    <ProtectedRoute>
                      <SubmitSpotPage />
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
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
            <ToastContainer position="bottom-right" autoClose={3000} />
          </BrowserRouter>
        </MessengerProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
