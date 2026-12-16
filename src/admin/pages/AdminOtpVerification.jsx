
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './AdminOtpVerification.css';

const AdminOtpVerification = () => {
  const navigate = useNavigate();

  const {
    verifyOtp,
    requestOtp,
    pendingOtpEmail,
    user,
    admin,
    loading: authLoading,
    otpVerified,
  } = useAuth();

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Determine the correct dashboard for the administrator.
  const getDashboardPath = () => {
    return admin?.role === 'owner'
      ? '/admin/super-admin'
      : '/admin/dashboard';
  };

  // Handle unauthenticated and unapproved users.
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      navigate('/admin/login', { replace: true });
      return;
    }

    if (admin && admin.status !== 'approved') {
      navigate('/admin/login', { replace: true });
    }
  }, [authLoading, user, admin, navigate]);

  // Redirect after successful OTP verification.
  useEffect(() => {
    if (
      authLoading ||
      !user ||
      !admin ||
      admin.status !== 'approved' ||
      !otpVerified
    ) {
      return;
    }

    navigate(getDashboardPath(), { replace: true });
  }, [authLoading, user, admin, otpVerified, navigate]);

  // Accept digits only and limit the code to six digits.
  const handleOtpChange = (e) => {
    const value = e.target.value
      .replace(/\D/g, '')
      .slice(0, 6);

    setOtp(value);
    setError('');
    setMessage('');
  };

  // Verify the submitted OTP.
  const handleVerify = async (e) => {
    e.preventDefault();

    if (loading || resending) return;

    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter the complete six-digit code.');
      return;
    }

    setError('');
    setMessage('');

    try {
      setLoading(true);

      const result = await verifyOtp(otp);

      if (!result?.success) {
        setError(
          result?.message ||
          'Verification failed. Please try again.'
        );
        return;
      }

      setOtp('');
      setMessage('Email verified successfully. Redirecting...');
    } catch (err) {
      console.error('OTP verification error:', err);

      setError(
        err?.message ||
        'Unable to verify your code. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Request a new OTP.
  const handleResend = async () => {
    if (resending || loading) return;

    setError('');
    setMessage('');

    try {
      setResending(true);

      const result = await requestOtp();

      if (!result?.success) {
        setError(
          result?.message ||
          'Could not resend the verification code.'
        );
        return;
      }

      setOtp('');
      setMessage(
        result?.alreadyVerified
          ? 'Your session is already verified. Redirecting...'
          : 'A new verification code has been sent to your email.'
      );
    } catch (err) {
      console.error('OTP resend error:', err);

      setError(
        err?.message ||
        'Unable to resend the code. Please try again.'
      );
    } finally {
      setResending(false);
    }
  };

  // Wait for Supabase session restoration.
  if (authLoading) {
    return (
      <div className="admin-otp-page">
        <div className="admin-otp-card">
          <p>Checking administrator session...</p>
        </div>
      </div>
    );
  }

  // Do not render the form for unauthenticated,
  // already verified, or unapproved users.
  if (
    !user ||
    otpVerified ||
    (admin && admin.status !== 'approved')
  ) {
    return null;
  }

  return (
    <div className="admin-otp-page">
      <div className="admin-otp-card">

        <div className="otp-brand">
          <div className="otp-brand-icon">AG</div>
          <h2>ALKEBULAN GLOBAL</h2>
          <p>ADMINISTRATOR PORTAL</p>
        </div>

        <div className="otp-icon">
          <svg
            width="34"
            height="34"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect
              x="3"
              y="5"
              width="18"
              height="14"
              rx="2"
            />
            <path d="m3 7 9 6 9-6" />
          </svg>
        </div>

        <h1>Verify your email</h1>

        <p className="otp-description">
          We've sent a six-digit verification code to your
          registered administrator email address.
        </p>

        <div className="otp-email">
          {pendingOtpEmail || user.email || 'Your registered email'}
        </div>

        <form onSubmit={handleVerify}>
          <label htmlFor="admin-otp">
            Verification code
          </label>

          <input
            id="admin-otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            value={otp}
            onChange={handleOtpChange}
            maxLength={6}
            disabled={loading || resending}
            required
            autoFocus
          />

          <p className="otp-hint">
            Your code expires after 5 minutes.
          </p>

          {error && (
            <div
              className="otp-alert otp-error"
              role="alert"
            >
              {error}
            </div>
          )}

          {message && (
            <div
              className="otp-alert otp-success"
              role="status"
            >
              {message}
            </div>
          )}

          <button
            type="submit"
            className="otp-verify-button"
            disabled={
              loading ||
              resending ||
              otp.length !== 6
            }
          >
            {loading
              ? 'Verifying...'
              : 'Verify and Continue'}
          </button>
        </form>

        <div className="otp-resend">
          <span>Didn't receive your code?</span>

          <button
            type="button"
            onClick={handleResend}
            disabled={resending || loading}
          >
            {resending ? 'Sending...' : 'Resend code'}
          </button>
        </div>

        <button
          type="button"
          className="otp-back-button"
          onClick={() =>
            navigate('/admin/login', { replace: true })
          }
        >
          Back to login
        </button>

        <div className="otp-security">
          <span>🔒</span>
          Your administrator account is protected by
          email verification.
        </div>

      </div>
    </div>
  );
};

export default AdminOtpVerification;
