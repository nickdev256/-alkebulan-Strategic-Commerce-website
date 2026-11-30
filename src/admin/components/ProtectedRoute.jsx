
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

  if (loading) {
    return (
      <div className="admin-auth-loading">
        <div className="admin-auth-loading__content">
          <div className="admin-auth-spinner" />
          <h2>ALKEBULAN GLOBAL</h2>
          <p>Verifying administrator access...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location }}
      />
    );
  }

  if (!otpVerified) {
    return (
      <Navigate
        to="/admin/verify-otp"
        replace
        state={{ from: location }}
      />
    );
  }

  if (!admin || admin.id !== user.id) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{
          from: location,
          error: 'Your administrator account could not be verified.',
        }}
      />
    );
  }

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

  const isOwner = admin.role === 'owner';
  const isSuperAdminRoute =
    location.pathname.startsWith('/admin/super-admin');

  const isAdminDashboardRoute =
    location.pathname === '/admin/dashboard';

  // Owners must use the Super Admin dashboard.
  if (isOwner && isAdminDashboardRoute) {
    return <Navigate to="/admin/super-admin" replace />;
  }

  // Ordinary administrators cannot access the Super Admin dashboard.
  if (!isOwner && isSuperAdminRoute) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <Outlet />;
}
