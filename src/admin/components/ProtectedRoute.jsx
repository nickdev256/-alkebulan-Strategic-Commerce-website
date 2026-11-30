
import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import './ProtectedRoute.css';

export default function ProtectedRoute() {
  const { user, admin, loading } = useAuth();
  const location = useLocation();

  // Wait until Supabase and the admin profile have been checked.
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

  // Redirect users who are not logged in.
  if (!user) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location }}
      />
    );
  }

  // Redirect authenticated users without an admin profile.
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

  // Only approved administrators can access protected pages.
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

  // Restrict the Super Admin Dashboard to the owner.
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

  // Approved and authorised administrator.
  return <Outlet />;
}
