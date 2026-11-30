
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

  // Wait for AuthContext to finish restoring the session.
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

  // Redirect only after successful OTP verification.
  useEffect(() => {
    if (otpVerified && admin?.status === 'approved') {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [otpVerified, admin, navigate]);

  const handleOtpChange = (e) => {
    const value = e.target.value
      .replace(/\D/g, '')
      .slice(0, 6);

    setOtp(value);
    setError('');
  };

  const handleVerify = async (e) => {
    e.preventDefault();

    setError('');
    setMessage('');

    if (otp.length !== 6) {
      setError('Please enter the complete six-digit code.');
      return;
    }

    try {
      setLoading(true);

      const result = await verifyOtp(otp);

      if (!result?.success) {
        setError(
          result?.message || 'Verification failed. Please try again.'
        );
        return;
      }

      setMessage('Email verified successfully. Redirecting...');

      // AuthContext will also redirect after updating otpVerified.
      navigate('/admin/dashboard', { replace: true });

    } catch (err) {
      setError(
        err.message || 'Unable to verify your code. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setMessage('');

    try {
      setResending(true);

      const result = await requestOtp();

      if (!result?.success) {
        setError(
          result?.message || 'Could not resend the verification code.'
        );
        return;
      }

      setOtp('');
      setMessage('A new verification code has been sent to your email.');

    } catch (err) {
      setError(
        err.message || 'Unable to resend the code. Please try again.'
      );
    } finally {
      setResending(false);
    }
  };

  // Do not render or redirect while authentication is being restored.
  if (authLoading) {
    return (
      <div className="admin-otp-page">
        <div className="admin-otp-card">
          <p>Checking administrator session...</p>
        </div>
      </div>
    );
  }

  if (!user || otpVerified) {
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
          >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
        </div>

        <h1>Verify your email</h1>

        <p className="otp-description">
          We've sent a six-digit verification code to your registered
          administrator email address.
        </p>

        <div className="otp-email">
          {pendingOtpEmail || user.email}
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
            disabled={loading}
            required
          />

          <p className="otp-hint">
            Your code expires after 5 minutes.
          </p>

          {error && (
            <div className="otp-alert otp-error">
              {error}
            </div>
          )}

          {message && (
            <div className="otp-alert otp-success">
              {message}
            </div>
          )}

          <button
            type="submit"
            className="otp-verify-button"
            disabled={loading || otp.length !== 6}
          >
            {loading ? 'Verifying...' : 'Verify and Continue'}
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
          onClick={() => navigate('/admin/login')}
        >
          Back to login
        </button>

        <div className="otp-security">
          <span>🔒</span>
          Your administrator account is protected by email verification.
        </div>

      </div>
    </div>
  );
};

export default AdminOtpVerification;
