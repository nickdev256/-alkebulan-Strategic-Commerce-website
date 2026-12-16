
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ArrowRight,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';
import './AdminLogin.css';

export default function AdminLogin() {
  const {
    login,
    loading,
    user,
    admin,
    otpVerified,
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [redirectAfterLogin, setRedirectAfterLogin] = useState(false);

  // ==========================================
  // DETERMINE DASHBOARD DESTINATION
  // ==========================================

  const getDashboardPath = (adminProfile) => {
    if (adminProfile?.role === 'owner') {
      return '/admin/super-admin';
    }

    const requestedPath = location.state?.from?.pathname;

    if (
      requestedPath?.startsWith('/admin/') &&
      requestedPath !== '/admin/login' &&
      requestedPath !== '/admin/verify-otp' &&
      requestedPath !== '/admin/super-admin'
    ) {
      return requestedPath;
    }

    return '/admin/dashboard';
  };

  // ==========================================
  // REDIRECT AFTER SUCCESSFUL LOGIN
  // ==========================================

  useEffect(() => {
    if (!redirectAfterLogin || loading || !user) {
      return;
    }

    // Password accepted, but OTP is still required.
    if (!otpVerified) {
      navigate('/admin/verify-otp', {
        replace: true,
        state: {
          email: user.email || email,
        },
      });

      return;
    }

    // Wait for the administrator profile.
    if (!admin) {
      return;
    }

    if (admin.id !== user.id || admin.status !== 'approved') {
      setError(
        'Your administrator account is not approved.'
      );

      setRedirectAfterLogin(false);
      return;
    }

    navigate(getDashboardPath(admin), {
      replace: true,
    });

  }, [
    redirectAfterLogin,
    loading,
    user,
    admin,
    otpVerified,
    navigate,
    location.state,
    email,
  ]);

  // ==========================================
  // LOGIN SUBMISSION
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitting) return;

    setError('');

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError(
        'Please enter your email address and password.'
      );
      return;
    }

    setSubmitting(true);
    setRedirectAfterLogin(false);

    try {
      const result = await login(cleanEmail, password);

      // A fresh login requires OTP.
      if (result?.requiresOtp) {
        navigate('/admin/verify-otp', {
          replace: true,
          state: {
            email: result.user?.email || cleanEmail,
          },
        });

        return;
      }

      // Session already verified by the backend.
      // Allow the redirect effect to select the
      // correct dashboard using the restored profile.
      if (result?.alreadyVerified) {
        setRedirectAfterLogin(true);
        return;
      }

      if (result?.success) {
        setRedirectAfterLogin(true);
        return;
      }

      setError(
        result?.message ||
        'Unable to complete administrator login.'
      );

    } catch (err) {
      console.error('Admin login error:', err);

      setError(
        err?.message ||
        'Unable to sign in. Please check your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ==========================================
  // LOGIN PAGE
  // ==========================================

  return (
    <AuthLayout>
      <div className="ag-auth-container">

        <Link to="/" className="ag-auth-brand">
          <span className="ag-auth-brand-mark">AG</span>

          <span>
            <strong>ALKEBULAN GLOBAL</strong>
            <small>
              STRATEGIC COMMERCE &amp; DEVELOPMENT
            </small>
          </span>
        </Link>

        <div className="ag-auth-card">

          <div className="ag-auth-icon">
            <LockKeyhole size={25} />
          </div>

          <p className="ag-auth-eyebrow">
            SECURE ADMINISTRATION
          </p>

          <h1>Welcome back.</h1>

          <p className="ag-auth-description">
            Sign in to access the Alkebulan Global
            content management system.
          </p>

          {location.state?.error && (
            <div
              className="ag-auth-alert ag-auth-alert--error"
              role="alert"
            >
              {location.state.error}
            </div>
          )}

          {error && (
            <div
              className="ag-auth-alert ag-auth-alert--error"
              role="alert"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {/* EMAIL */}
            <div className="ag-auth-field">
              <label htmlFor="admin-email">
                Email address
              </label>

              <div className="ag-auth-input-wrap">
                <Mail size={18} />

                <input
                  id="admin-email"
                  type="email"
                  placeholder="admin@example.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError('');
                  }}
                  autoComplete="username"
                  required
                  disabled={submitting}
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div className="ag-auth-field">
              <div className="ag-auth-label-row">
                <label htmlFor="admin-password">
                  Password
                </label>

                <Link to="/admin/forgot-password">
                  Forgot password?
                </Link>
              </div>

              <div className="ag-auth-input-wrap">
                <LockKeyhole size={18} />

                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError('');
                  }}
                  autoComplete="current-password"
                  required
                  disabled={submitting}
                />

                <button
                  type="button"
                  className="ag-auth-password-toggle"
                  onClick={() =>
                    setShowPassword((visible) => !visible)
                  }
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                >
                  {showPassword
                    ? <EyeOff size={18} />
                    : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* SUBMIT */}
            <button
              type="submit"
              className="ag-auth-submit"
              disabled={
                submitting ||
                loading ||
                !email.trim() ||
                !password
              }
            >
              {submitting
                ? 'Signing in...'
                : 'Sign in securely'}

              {!submitting && <ArrowRight size={18} />}
            </button>

          </form>

          {/* REGISTER */}
          <div className="ag-auth-register">
            <p>
              Don't have an administrator account?
            </p>

            <Link to="/admin/register">
              <UserPlus size={17} />
              Register here
              <ArrowRight size={16} />
            </Link>
          </div>

          {/* SECURITY */}
          <div className="ag-auth-security">
            <ShieldCheck size={17} />

            <span>
              Protected administrator access
            </span>
          </div>

        </div>

        <p className="ag-auth-footer">
          © {new Date().getFullYear()} Alkebulan Global LLC.
          All rights reserved.
        </p>

        <Link to="/" className="ag-auth-back">
          Return to website
        </Link>

      </div>
    </AuthLayout>
  );
}
