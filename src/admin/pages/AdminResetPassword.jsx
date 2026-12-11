
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import AuthLayout from '../components/AuthLayout';
import './AdminLogin.css';

export default function AdminResetPassword() {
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

    // Listen for Supabase authentication and recovery events.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (
        event === 'PASSWORD_RECOVERY' ||
        (session && event === 'SIGNED_IN')
      ) {
        setValidSession(Boolean(session));
        setChecking(false);
      }

      if (event === 'SIGNED_OUT') {
        setValidSession(false);
      }
    });

    // Check whether the recovery link established a session.
    const checkSession = async () => {
      try {
        const { data, error: sessionError } =
          await supabase.auth.getSession();

        if (!mounted) return;

        if (sessionError) {
          setValidSession(false);
          setError(sessionError.message);
        } else {
          setValidSession(Boolean(data?.session));
        }
      } catch (err) {
        if (!mounted) return;

        setValidSession(false);
        setError(
          err?.message || 'Unable to verify your recovery session.'
        );
      } finally {
        if (mounted) {
          setChecking(false);
        }
      }
    };

    checkSession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    const newPassword =
      typeof password === 'string' ? password : '';

    const confirmation =
      typeof confirmPassword === 'string'
        ? confirmPassword
        : '';

    if (newPassword.length < 8) {
      setError('Your password must contain at least 8 characters.');
      return;
    }

    if (newPassword !== confirmation) {
      setError('Your passwords do not match.');
      return;
    }

    try {
      setLoading(true);

      // Confirm that the recovery session is still active.
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) {
        throw sessionError;
      }

      if (!sessionData?.session) {
        setValidSession(false);
        throw new Error(
          'Your password recovery session has expired. Please request a new reset link.'
        );
      }

      // Update the administrator password.
      const { error: updateError } =
        await supabase.auth.updateUser({
          password: newPassword,
        });

      if (updateError) {
        throw updateError;
      }

      setSuccess(
        'Your password has been updated successfully. Redirecting to login...'
      );

      setPassword('');
      setConfirmPassword('');

      // End the recovery session after a successful update.
      await supabase.auth.signOut();

      setTimeout(() => {
        navigate('/admin/login', { replace: true });
      }, 2000);

    } catch (err) {
      setError(
        err?.message ||
          'Unable to update your password. Please try again.'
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
            <small>
              STRATEGIC COMMERCE &amp; DEVELOPMENT
            </small>
          </span>
        </Link>

        <section className="ag-auth-card">

          <div className="ag-auth-icon">
            <ShieldCheck size={25} />
          </div>

          <p className="ag-auth-eyebrow">
            ACCOUNT RECOVERY
          </p>

          <h2>Create New Password</h2>

          <p className="ag-auth-description">
            Enter your new administrator password below.
          </p>

          {checking ? (
            <div className="ag-auth-alert">
              Checking password recovery link...
            </div>
          ) : !validSession ? (
            <div className="ag-auth-alert ag-auth-alert--error">
              <p>
                Your password recovery link is invalid or has expired.
                Please request a new reset link.
              </p>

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
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                      minLength={8}
                      autoComplete="new-password"
                      required
                      disabled={loading || Boolean(success)}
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
                      onChange={(e) =>
                        setConfirmPassword(e.target.value)
                      }
                      minLength={8}
                      autoComplete="new-password"
                      required
                      disabled={loading || Boolean(success)}
                    />
                  </div>
                </label>

                <button
                  type="submit"
                  className="ag-auth-submit"
                  disabled={loading || Boolean(success)}
                >
                  {loading
                    ? 'Updating password...'
                    : 'Update Password'}
                </button>

              </form>
            </>
          )}

          <div className="ag-auth-security">
            <ShieldCheck size={16} />
            <span>
              Secure administrator account recovery
            </span>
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
