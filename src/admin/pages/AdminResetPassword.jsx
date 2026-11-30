
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';
import './AdminLogin.css';

export default function AdminResetPassword() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [validSession, setValidSession] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let mounted = true;

    const checkRecoverySession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error || !data.session) {
        setValidSession(false);
      } else {
        setValidSession(true);
      }

      setChecking(false);
    };

    checkRecoverySession();

    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password.length < 8) {
      setError('Your password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    try {
      setLoading(true);

      await updatePassword(password);

      setSuccess(
        'Your password has been updated successfully. You can now sign in.'
      );

      await supabase.auth.signOut();

      setTimeout(() => {
        navigate('/admin/login', { replace: true });
      }, 2000);

    } catch (err) {
      setError(
        err.message || 'Unable to update your password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="ag-auth-container">
        <Link to="/admin/login" className="ag-auth-back">
          <ArrowLeft size={16} />
          Back to login
        </Link>

        <Link to="/" className="ag-auth-brand">
          <span className="ag-auth-brand-mark">AG</span>
          <span>
            <strong>ALKEBULAN GLOBAL</strong>
            <small>STRATEGIC COMMERCE &amp; DEVELOPMENT</small>
          </span>
        </Link>

        <section className="ag-auth-card">
          <div className="ag-auth-icon">
            <ShieldCheck size={25} />
          </div>

          <p className="ag-auth-eyebrow">ACCOUNT RECOVERY</p>
          <h2>Create New Password</h2>

          <p className="ag-auth-description">
            Enter your new administrator password below.
          </p>

          {checking ? (
            <p>Checking password recovery link...</p>
          ) : !validSession ? (
            <div className="ag-auth-alert ag-auth-alert--error">
              Your password recovery link is invalid or has expired.
              Please request a new reset link.
              <p>
                <Link to="/admin/forgot-password">
                  Request another reset link
                </Link>
              </p>
            </div>
          ) : (
            <>
              {error && (
                <div className="ag-auth-alert ag-auth-alert--error">
                  {error}
                </div>
              )}

              {success && (
                <div className="ag-auth-alert ag-auth-alert--success">
                  {success}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <label className="ag-auth-field">
                  New Password
                  <div className="ag-auth-input-wrap">
                    <Lock size={17} />
                    <input
                      type="password"
                      placeholder="Enter new password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />
                  </div>
                </label>

                <label className="ag-auth-field">
                  Confirm New Password
                  <div className="ag-auth-input-wrap">
                    <Lock size={17} />
                    <input
                      type="password"
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />
                  </div>
                </label>

                <button
                  type="submit"
                  className="ag-auth-submit"
                  disabled={loading || Boolean(success)}
                >
                  {loading ? 'Updating password...' : 'Update Password'}
                </button>
              </form>
            </>
          )}

          <div className="ag-auth-security">
            <ShieldCheck size={16} />
            <span>Secure administrator account recovery</span>
          </div>
        </section>

        <p className="ag-auth-footer">
          © {new Date().getFullYear()} Alkebulan Global LLC.
          All rights reserved.
        </p>
      </div>
    </AuthLayout>
  );
}
