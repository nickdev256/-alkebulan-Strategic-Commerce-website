
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  ShieldCheck,
  CheckCircle2,
  Mail,
} from 'lucide-react';

import { supabase } from '../../lib/supabase';
import AuthLayout from '../components/AuthLayout';
import './AdminRegister.css';

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export default function AdminRegister() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const normalizedEmail = email.trim().toLowerCase();

  const submitAdministratorRequest = async (accessToken) => {
    if (!API_URL) {
      throw new Error(
        'VITE_API_URL is missing from your frontend environment variables.'
      );
    }

    const response = await fetch(`${API_URL}/api/admin/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        full_name: fullName.trim(),
      }),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        result.message ||
        result.error ||
        'Your administrator request could not be submitted.'
      );
    }

    return result;
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      setError('Your password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    setSubmitting(true);

    try {
      // Clear any existing session before creating the account.
      const { data: currentSession } = await supabase.auth.getSession();

      if (currentSession.session) {
        await supabase.auth.signOut();
      }

      // Create the Supabase account without an email OTP step.
      const { data, error: signUpError } =
        await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
          },
        });

      if (signUpError) throw signUpError;

      if (!data.user || !data.session?.access_token) {
        throw new Error(
          'Account creation did not produce an active session. Check that email confirmation is disabled in Supabase.'
        );
      }

      // Submit the administrator profile to the backend.
      await submitAdministratorRequest(data.session.access_token);

      setSuccess(true);

      // Sign out until the Super Admin approves the account.
      await supabase.auth.signOut().catch(() => {});

    } catch (err) {
      setError(
        err.message || 'Unable to create your administrator account.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="ag-auth-container">

        <Link to="/" className="ag-auth-brand">
          <span className="ag-auth-brand-mark">AG</span>
          <span>
            <strong>ALKEBULAN GLOBAL</strong>
            <small>STRATEGIC COMMERCE &amp; DEVELOPMENT</small>
          </span>
        </Link>

        <div className="ag-auth-card">

          <div className="ag-auth-icon">
            {success
              ? <CheckCircle2 size={25} />
              : <ShieldCheck size={25} />}
          </div>

          <p className="ag-auth-eyebrow">
            {success
              ? 'REGISTRATION COMPLETE'
              : 'ADMINISTRATOR REGISTRATION'}
          </p>

          <h1>
            {success
              ? 'Request submitted.'
              : 'Create your account.'}
          </h1>

          <p className="ag-auth-description">
            {success
              ? 'Your administrator registration request has been submitted successfully. The Super Admin must approve your account before you can access the CMS.'
              : 'Create an administrator account to request access to the Alkebulan Global CMS.'}
          </p>

          {error && (
            <div className="ag-auth-alert ag-auth-alert--error">
              {error}
            </div>
          )}

          {!success && (
            <form onSubmit={handleRegister}>

              <div className="ag-auth-field">
                <label htmlFor="register-name">Full name</label>

                <div className="ag-auth-input-wrap">
                  <UserRound size={18} />

                  <input
                    id="register-name"
                    type="text"
                    placeholder="Your full name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    autoComplete="name"
                    required
                  />
                </div>
              </div>

              <div className="ag-auth-field">
                <label htmlFor="register-email">Email address</label>

                <div className="ag-auth-input-wrap">
                  <Mail size={18} />

                  <input
                    id="register-email"
                    type="email"
                    placeholder="Your email address"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="ag-auth-field">
                <label htmlFor="register-password">Create password</label>

                <div className="ag-auth-input-wrap">
                  <LockKeyhole size={18} />

                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="ag-auth-password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="ag-auth-field">
                <label htmlFor="register-confirm-password">
                  Confirm password
                </label>

                <div className="ag-auth-input-wrap">
                  <LockKeyhole size={18} />

                  <input
                    id="register-confirm-password"
                    type="password"
                    placeholder="Enter your password again"
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    autoComplete="new-password"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="ag-auth-submit"
                disabled={submitting}
              >
                {submitting
                  ? 'Creating account...'
                  : 'Create administrator account'}
              </button>

            </form>
          )}

          {success && (
            <div className="ag-register-success">
              <CheckCircle2 size={38} />

              <h2>Awaiting approval</h2>

              <p>
                Your account has been created with pending administrator
                status. The Super Admin must approve your access.
              </p>

              <button
                type="button"
                className="ag-auth-submit"
                onClick={() => navigate('/admin/login', { replace: true })}
              >
                Return to administrator login
              </button>
            </div>
          )}

          {!success && (
            <div className="ag-auth-security">
              <ShieldCheck size={17} />
              <span>
                Super Admin approval required before CMS access
              </span>
            </div>
          )}

        </div>

        <p className="ag-auth-footer">
          © {new Date().getFullYear()} Alkebulan Global LLC.
          All rights reserved.
        </p>

        <Link to="/admin/login" className="ag-auth-back">
          Return to administrator login
        </Link>

      </div>
    </AuthLayout>
  );
}
