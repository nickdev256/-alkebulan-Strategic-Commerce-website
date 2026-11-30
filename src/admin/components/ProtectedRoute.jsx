
import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import './ProtectedRoute.css';

export default function ProtectedRoute() {
  const {
    user,
    admin,
    loading,
    otpVerified,
  } = useAuth();

  const location = useLocation();

  // ==========================================
  // WAIT FOR AUTHENTICATION CHECK
  // ==========================================

  if (loading) {
    return (
      <div className="admin-auth-loading">
        <div className="admin-auth-loading__content">
          <div className="admin-auth-spinner" />

          <h2>ALK​EBULAN GLOBAL</h2>

          <p>Verifying administrator access...</p>
        </div>
      </div>
    );
  }

  // ==========================================
  // REQUIRE LOGIN
  // ==========================================

  if (!user) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location }}
      />
    );
  }

  // ==========================================
  // REQUIRE EMAIL OTP VERIFICATION
  // ==========================================

  if (!otpVerified) {
    return (
      <Navigate
        to="/admin/verify-otp"
        replace
        state={{ from: location }}
      />
    );
  }

  // ==========================================
  // REQUIRE ADMINISTRATOR PROFILE
  // ==========================================

  if (!admin) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{
          from: location,
          error: 'Your account is not authorised to access the CMS.',
        }}
      />
    );
  }

  // ==========================================
  // VERIFY PROFILE OWNERSHIP
  // ==========================================

  if (admin.id !== user.id) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{
          error: 'Administrator authentication could not be confirmed.',
        }}
      />
    );
  }

  // ==========================================
  // REQUIRE APPROVED ADMINISTRATOR
  // ==========================================

  if (admin.status !== 'approved') {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{
          error:
            admin.status === 'pending'
              ? 'Your administrator account is awaiting approval.'
              : 'Your administrator account has not been approved.',
        }}
      />
    );
  }

  // ==========================================
  // RESTRICT SUPER ADMIN DASHBOARD
  // ==========================================

  const isSuperAdminRoute =
    location.pathname.startsWith('/admin/super-admin');

  if (isSuperAdminRoute && admin.role !== 'owner') {
    return (
      <Navigate
        to="/admin/dashboard"
        replace
      />
    );
  }

  // ==========================================
  // GRANT ACCESS
  // ==========================================

  return <Outlet />;
}
