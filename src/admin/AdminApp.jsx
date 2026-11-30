
import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import AdminLogin from './pages/AdminLogin';
import AdminRegister from './pages/AdminRegister';
import ForgotPassword from './pages/ForgotPassword';
import AdminDashboard from './pages/AdminDashboard';
import SuperAdminDashboard from './pages/SuperAdminDashboard';

/*
 * The CMS is loaded independently when someone opens an /admin page,
 * so public visitors never download the admin code, Supabase or its icons.
 */

const TITLES = {
  '/admin/login': 'Administrator Sign In',
  '/admin/register': 'Complete Administrator Registration',
  '/admin/forgot-password': 'Reset Password',
  '/admin/dashboard': 'Dashboard',
  '/admin/super-admin': 'Super Admin Dashboard',
};

// Browser-tab title for each admin page, and keep these pages out of search
// engines.
function AdminMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const page = TITLES[pathname.replace(/\/+$/, '')] || 'Administration';
    document.title = `${page} | Alkebulan Global CMS`;

    let robots = document.head.querySelector('meta[name="robots"]');

    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }

    robots.content = 'noindex, nofollow';

    document.head.querySelector('link[rel="canonical"]')?.remove();
  }, [pathname]);

  return null;
}

export default function AdminApp() {
  return (
    <AuthProvider>
      <AdminMeta />

      <Routes>
        <Route path="login" element={<AdminLogin />} />
        <Route path="register" element={<AdminRegister />} />
        <Route path="forgot-password" element={<ForgotPassword />} />

        <Route element={<ProtectedRoute />}>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="super-admin" element={<SuperAdminDashboard />} />
        </Route>

        <Route
          index
          element={<Navigate to="/admin/login" replace />}
        />

        <Route
          path="*"
          element={<Navigate to="/admin/login" replace />}
        />
      </Routes>
    </AuthProvider>
  );
}
