
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { supabase } from '../../lib/supabase';

const AuthContext = createContext(null);

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/$/, '');

// ==========================================
// BACKEND REQUEST HELPER
// ==========================================

const adminApiRequest = async (endpoint, accessToken, options = {}) => {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error('The server returned an invalid response.');
  }

  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Request failed.');
  }

  return result;
};

// ==========================================
// AUTH PROVIDER
// ==========================================

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const [otpVerified, setOtpVerified] = useState(false);
  const [pendingOtpEmail, setPendingOtpEmail] = useState('');

  const [permissions, setPermissions] = useState([]);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [permissionsError, setPermissionsError] = useState(null);

  // ==========================================
  // CLEAR AUTHENTICATION STATE
  // ==========================================

  const clearAuthState = useCallback(() => {
    setUser(null);
    setAdmin(null);
    setOtpVerified(false);
    setPendingOtpEmail('');
    setPermissions([]);
    setPermissionsError(null);
    setPermissionsLoading(false);
  }, []);

  // ==========================================
  // VERIFY ADMINISTRATOR PROFILE
  // Does not grant dashboard access.
  // ==========================================

  const verifyAdmin = useCallback(async (authUser) => {
    if (!authUser?.id) {
      return null;
    }

    const { data, error } = await supabase
      .from('admin_users')
      .select('id, email, full_name, role, status, created_at')
      .eq('id', authUser.id)
      .maybeSingle();

    if (error) {
      console.error('Admin verification failed:', error);
      throw new Error('Unable to verify administrator access.');
    }

    if (!data) {
      return null;
    }

    // Ensure the administrator profile belongs to this email.
    if (
      data.email?.trim().toLowerCase() !==
      authUser.email?.trim().toLowerCase()
    ) {
      return null;
    }

    return data;
  }, []);

  // ==========================================
  // FETCH ADMINISTRATOR PERMISSIONS
  // Only called after OTP verification.
  // ==========================================

  const fetchPermissions = useCallback(async (accessToken, role) => {
    if (!accessToken) {
      setPermissions([]);
      setPermissionsError('Authentication token is missing.');
      throw new Error('Authentication token is missing.');
    }

    setPermissionsLoading(true);
    setPermissionsError(null);

    try {
      if (role === 'owner') {
        setPermissions([]);
        return [];
      }

      const result = await adminApiRequest(
        '/api/admin/permissions/me',
        accessToken
      );

      const assignedPermissions = Array.isArray(result.permissions)
        ? result.permissions
        : [];

      setPermissions(assignedPermissions);

      return assignedPermissions;
    } catch (error) {
      console.error('Permission loading failed:', error);

      setPermissions([]);
      setPermissionsError(error.message);

      throw error;
    } finally {
      setPermissionsLoading(false);
    }
  }, []);

  // ==========================================
  // REQUEST EMAIL OTP
  // ==========================================

  const requestOtp = useCallback(async () => {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error || !session?.access_token || !session.user) {
      throw new Error(
        'Your login session has expired. Please log in again.'
      );
    }

    const result = await adminApiRequest(
      '/api/admin/auth/otp/request',
      session.access_token,
      {
        method: 'POST',
      }
    );

    setPendingOtpEmail(session.user.email || '');
    setOtpVerified(false);
    setAdmin(null);
    setPermissions([]);

    return result;
  }, []);

  // ==========================================
  // VERIFY EMAIL OTP
  // ==========================================

  const verifyOtp = useCallback(async (code) => {
    const normalizedCode = String(code || '').trim();

    if (!/^\d{6}$/.test(normalizedCode)) {
      throw new Error(
        'Enter the valid six-digit verification code.'
      );
    }

    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error || !session?.access_token || !session.user) {
      throw new Error(
        'Your login session has expired. Please log in again.'
      );
    }

    // Verify the supplied OTP.
    const result = await adminApiRequest(
      '/api/admin/auth/otp/verify',
      session.access_token,
      {
        method: 'POST',
        body: JSON.stringify({
          otp: normalizedCode,
        }),
      }
    );

    if (!result.success) {
      throw new Error('Email verification failed.');
    }

    // Confirm verification with the backend.
    const status = await adminApiRequest(
      '/api/admin/auth/otp/status',
      session.access_token
    );

    if (status.verified !== true) {
      throw new Error(
        'Your email verification could not be confirmed.'
      );
    }

    // Recheck administrator approval.
    const adminProfile = await verifyAdmin(session.user);

    if (!adminProfile || adminProfile.status !== 'approved') {
      throw new Error(
        'Your administrator account is not approved.'
      );
    }

    // Load permissions only after OTP is confirmed.
    await fetchPermissions(
      session.access_token,
      adminProfile.role
    );

    // Grant administrator access.
    setUser(session.user);
    setAdmin(adminProfile);
    setOtpVerified(true);
    setPendingOtpEmail('');

    return {
      success: true,
      user: session.user,
      admin: adminProfile,
    };
  }, [verifyAdmin, fetchPermissions]);

  // ==========================================
  // CHECK OTP STATUS ON EXISTING SESSION
  // ==========================================

  const checkOtpStatus = useCallback(async (accessToken) => {
    const result = await adminApiRequest(
      '/api/admin/auth/otp/status',
      accessToken
    );

    return result.verified === true;
  }, []);

  // ==========================================
  // AUTHENTICATION STATE LISTENER
  // ==========================================

  useEffect(() => {
    let mounted = true;
    let verificationRequest = 0;

    const handleAuthChange = async (session) => {
      const currentRequest = ++verificationRequest;

      if (!session?.user) {
        if (!mounted) return;

        clearAuthState();
        setLoading(false);
        return;
      }

      if (!mounted) return;

      // A signed-in user is not automatically an authenticated admin.
      setUser(session.user);
      setAdmin(null);
      setOtpVerified(false);
      setPendingOtpEmail(session.user.email || '');
      setPermissions([]);
      setPermissionsError(null);

      try {
        const adminProfile = await verifyAdmin(session.user);

        if (!mounted || currentRequest !== verificationRequest) {
          return;
        }

        if (
          !adminProfile ||
          adminProfile.status !== 'approved'
        ) {
          setAdmin(null);
          setPermissions([]);
          return;
        }

        // Check whether this exact Supabase session completed OTP.
        const verified = await checkOtpStatus(
          session.access_token
        );

        if (!mounted || currentRequest !== verificationRequest) {
          return;
        }

        if (!verified) {
          setOtpVerified(false);
          setAdmin(null);
          setPermissions([]);
          return;
        }

        // Restore permissions only for a verified session.
        await fetchPermissions(
          session.access_token,
          adminProfile.role
        );

        if (!mounted || currentRequest !== verificationRequest) {
          return;
        }

        setAdmin(adminProfile);
        setOtpVerified(true);
        setPendingOtpEmail('');

      } catch (error) {
        console.error(
          'Administrator authentication error:',
          error
        );

        if (
          mounted &&
          currentRequest === verificationRequest
        ) {
          setAdmin(null);
          setOtpVerified(false);
          setPermissions([]);
          setPermissionsError(error.message);
        }

      } finally {
        if (
          mounted &&
          currentRequest === verificationRequest
        ) {
          setLoading(false);
        }
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      if (event === 'SIGNED_OUT' || !session?.user) {
        verificationRequest += 1;

        clearAuthState();
        setLoading(false);

        return;
      }

      // Avoid doing asynchronous Supabase work directly
      // inside the auth state callback.
      Promise.resolve().then(() => {
        if (mounted) {
          return handleAuthChange(session);
        }
      });
    });

    // Restore an existing session on page refresh.
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.error('Session retrieval failed:', error);

        clearAuthState();
        setLoading(false);

        return;
      }

      // An auth event has already started processing.
      if (verificationRequest > 0) return;

      handleAuthChange(data.session);
    });

    return () => {
      mounted = false;
      verificationRequest += 1;
      subscription.unsubscribe();
    };
  }, [
    verifyAdmin,
    fetchPermissions,
    checkOtpStatus,
    clearAuthState,
  ]);

  // ==========================================
  // LOGIN
  // ==========================================

  const login = async (email, password) => {
    const normalizedEmail = email.trim().toLowerCase();

    setLoading(true);
    setOtpVerified(false);
    setAdmin(null);
    setPermissions([]);
    setPermissionsError(null);

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

      if (error) {
        throw new Error(error.message);
      }

      if (!data.user || !data.session) {
        await supabase.auth.signOut();

        throw new Error(
          'Unable to authenticate this account.'
        );
      }

      setUser(data.user);

      // Check administrator profile and approval.
      const adminProfile = await verifyAdmin(data.user);

      if (!adminProfile) {
        throw new Error(
          'This account is not authorised to access the administration portal.'
        );
      }

      if (adminProfile.status === 'pending') {
        throw new Error(
          'Your administrator account is awaiting approval from the CMS owner.'
        );
      }

      if (adminProfile.status === 'rejected') {
        throw new Error(
          'Your administrator access request has been rejected. Please contact the website owner.'
        );
      }

      if (adminProfile.status !== 'approved') {
        throw new Error(
          'Your administrator account is not currently authorised.'
        );
      }

      // Request a fresh OTP for this login session.
      await requestOtp();

      // Do not grant admin access before OTP verification.
      setUser(data.user);
      setAdmin(null);
      setOtpVerified(false);
      setPendingOtpEmail(
        data.user.email || normalizedEmail
      );
      setPermissions([]);

      return {
        success: true,
        requiresOtp: true,
        user: data.user,
      };

    } catch (error) {
      await supabase.auth.signOut();

      clearAuthState();

      throw error;

    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const logout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw new Error(error.message);
    }

    clearAuthState();
  };

  // ==========================================
  // REQUEST PASSWORD RESET
  // ==========================================

  const resetPassword = async (email) => {
    const normalizedEmail = email.trim().toLowerCase();

    const { error } = await supabase.auth.resetPasswordForEmail(
      normalizedEmail,
      {
        redirectTo: `${window.location.origin}/admin/forgot-password`,
      }
    );

    if (error) {
      throw new Error(error.message);
    }

    return true;
  };

  // ==========================================
  // UPDATE PASSWORD
  // ==========================================

  const updatePassword = async (password) => {
    if (!password || password.length < 8) {
      throw new Error(
        'Your password must contain at least 8 characters.'
      );
    }

    const { data, error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (data.user) {
      setUser(data.user);
    }

    return data.user;
  };

  // ==========================================
  // AUTHENTICATION STATUS
  // ==========================================

  const isAdmin = Boolean(
    user &&
    admin &&
    otpVerified &&
    admin.id === user.id &&
    admin.status === 'approved'
  );

  const isOwner = Boolean(
    isAdmin && admin.role === 'owner'
  );

  // ==========================================
  // PERMISSION CHECKER
  // ==========================================

  const hasPermission = useCallback((permission) => {
    if (!isAdmin) {
      return false;
    }

    if (admin?.role === 'owner') {
      return true;
    }

    return permissions.includes(permission);
  }, [isAdmin, admin, permissions]);

  // ==========================================
  // CONTEXT VALUE
  // ==========================================

  const value = {
    user,
    admin,
    loading,

    otpVerified,
    pendingOtpEmail,

    permissions,
    permissionsLoading,
    permissionsError,

    isAuthenticated: isAdmin,
    isAdmin,
    isOwner,

    hasPermission,

    login,
    logout,

    requestOtp,
    verifyOtp,

    resetPassword,
    updatePassword,

    verifyAdmin,
    fetchPermissions,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ==========================================
// CUSTOM AUTHENTICATION HOOK
// ==========================================

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside an AuthProvider.'
    );
  }

  return context;
}
