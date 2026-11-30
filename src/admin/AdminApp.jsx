
import { useEffect } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import AdminLogin from './pages/AdminLogin';
import AdminRegister from './pages/AdminRegister';
import ForgotPassword from './pages/ForgotPassword';
import AdminOtpVerification from './pages/AdminOtpVerification';

import AdminDashboard from './pages/AdminDashboard';
import SuperAdminDashboard from './pages/SuperAdminDashboard';

// ==========================================
// ADMIN PAGE TITLES
// ==========================================

const TITLES = {
  '/admin/login': 'Administrator Sign In',
  '/admin/register': 'Complete Administrator Registration',
  '/admin/forgot-password': 'Reset Password',
  '/admin/verify-otp': 'Email Verification',
  '/admin/dashboard': 'Dashboard',
  '/admin/super-admin': 'Super Admin Dashboard',
};

// ==========================================
// ADMIN PAGE META
// ==========================================

function AdminMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const page =
      TITLES[pathname.replace(/\/+$/, '')] || 'Administration';

    document.title = `${page} | Alkebulan Global CMS`;

    let robots = document.head.querySelector(
      'meta[name="robots"]'
    );

    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }

    robots.content = 'noindex, nofollow';

    document.head
      .querySelector('link[rel="canonical"]')
      ?.remove();
  }, [pathname]);

  return null;
}

// ==========================================
// ADMIN APPLICATION
// ==========================================

export default function AdminApp() {
  return (
    <AuthProvider>
      <AdminMeta />

      <Routes>
        {/* PUBLIC AUTHENTICATION ROUTES */}

        <Route
          path="login"
          element={<AdminLogin />}
        />

        <Route
          path="register"
          element={<AdminRegister />}
        />

        <Route
          path="forgot-password"
          element={<ForgotPassword />}
        />

        {/* EMAIL OTP VERIFICATION */}

        <Route
          path="verify-otp"
          element={<AdminOtpVerification />}
        />

        {/* PROTECTED ADMIN DASHBOARDS */}

        <Route element={<ProtectedRoute />}>
          <Route
            path="dashboard"
            element={<AdminDashboard />}
          />

          <Route
            path="super-admin"
            element={<SuperAdminDashboard />}
          />
        </Route>

        {/* DEFAULT ROUTES */}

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
