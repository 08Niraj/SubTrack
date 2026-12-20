import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/common/ProtectedRoute.jsx';
import { PublicRoute } from './components/common/PublicRoute.jsx';
import { ToastProvider } from './components/common/Toast.jsx';
import { AppLayout } from './components/layout/AppLayout.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { AddSubscriptionPage } from './pages/AddSubscriptionPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { EditSubscriptionPage } from './pages/EditSubscriptionPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { SubscriptionDetailPage } from './pages/SubscriptionDetailPage.jsx';
import { SubscriptionsPage } from './pages/SubscriptionsPage.jsx';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            <Route
              path="/login"
              element={
                <PublicRoute>
                  <LoginPage />
                </PublicRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicRoute>
                  <RegisterPage />
                </PublicRoute>
              }
            />

            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/subscriptions" element={<SubscriptionsPage />} />
              <Route path="/subscriptions/new" element={<AddSubscriptionPage />} />
              <Route path="/subscriptions/:id" element={<SubscriptionDetailPage />} />
              <Route path="/subscriptions/:id/edit" element={<EditSubscriptionPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
