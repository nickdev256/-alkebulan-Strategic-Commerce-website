import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import { supabase } from '../../lib/supabase';

const AuthContext = createContext(null);

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/$/, '');

const REQUEST_TIMEOUT = 15000;

// ==========================================
// BACKEND REQUEST HELPER
// ==========================================

const adminApiRequest = async (endpoint, accessToken, options = {}) => {
  if (!accessToken) {
    throw new Error('Authentication token is missing.');
  }

  const controller = new AbortController();

  const timeoutId = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT
  );

  try {
    // Prevent browser caching of authentication GET requests.
    const isGet =
      !options.method ||
      options.method.toUpperCase() === 'GET';

    const separator = endpoint.includes('?') ? '&' : '?';

    const requestUrl = isGet
      ? `${API_URL}${endpoint}${separator}_=${Date.now()}`
      : `${API_URL}${endpoint}`;

    const response = await fetch(requestUrl, {
      ...options,

      // Browser-level cache control.
      // Do NOT manually send Cache-Control or Pragma headers.
      cache: 'no-store',

      signal: controller.signal,

      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',

        // Preserve any headers supplied by the caller.
        ...options.headers,
      },
    });

    // 304 responses do not contain a normal response body.
    if (response.status === 304) {
      throw new Error(
        'The server returned a cached response. Please retry.'
      );
    }

    const responseText =
      response.status === 204
        ? ''
        : await response.text();

    let result = null;

    if (responseText) {
      try {
        result = JSON.parse(responseText);
      } catch {
        console.error(
          'Invalid backend response:',
          responseText
        );

        throw new Error(
          'The server returned an invalid response.'
        );
      }
    }

    if (!response.ok || !result?.success) {
      throw new Error(
        result?.message ||
        `Request failed with status ${response.status}.`
      );
    }

    return result;

  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(
        'The administrator server took too long to respond. Please try again.'
      );
    }

    throw error;

  } finally {
    clearTimeout(timeoutId);
  }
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

  // Tracks the newest authentication operation.
  const verificationRequestRef = useRef(0);

  // Prevents duplicate OTP status requests for the same token.
  const statusChecksRef = useRef(new Map());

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

    statusChecksRef.current.clear();
  }, []);

  // ==========================================
  // VERIFY ADMINISTRATOR PROFILE
  // ==========================================

  const verifyAdmin = useCallback(async (authUser) => {
    if (!authUser?.id) {
      return null;
    }

    const { data, error } = await supabase
      .from('admin_users')
      .select(
        'id, email, full_name, role, status, created_at'
      )
      .eq('id', authUser.id)
      .maybeSingle();

    if (error) {
      console.error(
        'Admin verification failed:',
        error
      );

      throw new Error(
        'Unable to verify administrator access.'
      );
    }

    if (!data) {
      return null;
    }

    const profileEmail = String(data.email || '')
      .trim()
      .toLowerCase();

    const authEmail = String(authUser.email || '')
      .trim()
      .toLowerCase();

    if (!profileEmail || profileEmail !== authEmail) {
      return null;
    }

    return data;
  }, []);

  // ==========================================
  // FETCH ADMINISTRATOR PERMISSIONS
  // ==========================================

  const fetchPermissions = useCallback(
    async (accessToken, role) => {
      if (!accessToken) {
        throw new Error(
          'Authentication token is missing.'
        );
      }

      setPermissionsLoading(true);
      setPermissionsError(null);

      try {
        // Owner automatically has all permissions.
        if (role === 'owner') {
          setPermissions([]);
          return [];
        }

        const result = await adminApiRequest(
          '/api/admin/permissions/me',
          accessToken
        );

        const assignedPermissions =
          Array.isArray(result.permissions)
            ? result.permissions
            : [];

        setPermissions(assignedPermissions);

        return assignedPermissions;

      } catch (error) {
        console.error(
          'Permission loading failed:',
          error
        );

        setPermissions([]);
        setPermissionsError(error.message);

        throw error;

      } finally {
        setPermissionsLoading(false);
      }
    },
    []
  );

  // ==========================================
  // REQUEST EMAIL OTP
  // ==========================================

  const requestOtp = useCallback(async () => {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (
      error ||
      !session?.access_token ||
      !session.user
    ) {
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

    setPendingOtpEmail(
      session.user.email || ''
    );

    setOtpVerified(false);
    setAdmin(null);
    setPermissions([]);

    return result;
  }, []);

  // ==========================================
  // VERIFY EMAIL OTP
  // ==========================================

  const verifyOtp = useCallback(
    async (code) => {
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

      if (
        error ||
        !session?.access_token ||
        !session.user
      ) {
        throw new Error(
          'Your login session has expired. Please log in again.'
        );
      }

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

      if (!result?.success) {
        throw new Error(
          'Email verification failed.'
        );
      }

      const adminProfile =
        await verifyAdmin(session.user);

      if (
        !adminProfile ||
        adminProfile.status !== 'approved'
      ) {
        throw new Error(
          'Your administrator account is not approved.'
        );
      }

      await fetchPermissions(
        session.access_token,
        adminProfile.role
      );

      setUser(session.user);
      setAdmin(adminProfile);
      setOtpVerified(true);
      setPendingOtpEmail('');

      return {
        success: true,
        user: session.user,
        admin: adminProfile,
      };
    },
    [verifyAdmin, fetchPermissions]
  );

  // ==========================================
  // CHECK OTP STATUS
  // ==========================================

  const checkOtpStatus = useCallback(
    async (accessToken) => {
      if (!accessToken) {
        throw new Error(
          'Authentication token is missing.'
        );
      }

      const existingRequest =
        statusChecksRef.current.get(accessToken);

      if (existingRequest) {
        return existingRequest;
      }

      const statusRequest = adminApiRequest(
        '/api/admin/auth/otp/status',
        accessToken
      )
        .then(
          (result) =>
            result.verified === true
        )
        .catch((error) => {
          statusChecksRef.current.delete(
            accessToken
          );

          throw error;
        });

      statusChecksRef.current.set(
        accessToken,
        statusRequest
      );

      // Prevent unlimited token entries.
      if (statusChecksRef.current.size > 20) {
        const oldestKey =
          statusChecksRef.current.keys().next().value;

        if (
          oldestKey !== undefined &&
          oldestKey !== accessToken
        ) {
          statusChecksRef.current.delete(
            oldestKey
          );
        }
      }

      return statusRequest;
    },
    []
  );

  // ==========================================
  // PROCESS RESTORED AUTHENTICATION SESSION
  // ==========================================

  const handleAuthChange = useCallback(
    async (session) => {
      const currentRequest =
        ++verificationRequestRef.current;

      if (!session?.user) {
        clearAuthState();
        setLoading(false);
        return;
      }

      setLoading(true);

      setUser(session.user);
      setAdmin(null);
      setOtpVerified(false);
      setPendingOtpEmail('');

      setPermissions([]);
      setPermissionsError(null);

      try {
        const adminProfile =
          await verifyAdmin(session.user);

        if (
          currentRequest !==
          verificationRequestRef.current
        ) {
          return;
        }

        if (
          !adminProfile ||
          adminProfile.status !== 'approved'
        ) {
          setAdmin(null);
          setPendingOtpEmail('');
          setPermissions([]);
          return;
        }

        setPendingOtpEmail(
          session.user.email || ''
        );

        const verified =
          await checkOtpStatus(
            session.access_token
          );

        if (
          currentRequest !==
          verificationRequestRef.current
        ) {
          return;
        }

        if (!verified) {
          setOtpVerified(false);
          setAdmin(null);
          setPermissions([]);
          return;
        }

        await fetchPermissions(
          session.access_token,
          adminProfile.role
        );

        if (
          currentRequest !==
          verificationRequestRef.current
        ) {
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
          currentRequest ===
          verificationRequestRef.current
        ) {
          setAdmin(null);
          setOtpVerified(false);
          setPermissions([]);
          setPermissionsError(
            error.message
          );
        }

      } finally {
        if (
          currentRequest ===
          verificationRequestRef.current
        ) {
          setLoading(false);
        }
      }
    },
    [
      clearAuthState,
      verifyAdmin,
      checkOtpStatus,
      fetchPermissions,
    ]
  );

  // ==========================================
  // AUTHENTICATION STATE LISTENER
  // ==========================================

  useEffect(() => {
    let mounted = true;

    const handleAuthEvent = (
      event,
      session
    ) => {
      if (!mounted) return;

      // ========================================
      // LOGOUT
      // ========================================

      if (
        event === 'SIGNED_OUT' ||
        !session?.user
      ) {
        verificationRequestRef.current += 1;

        clearAuthState();
        setLoading(false);

        return;
      }

      // ========================================
      // PASSWORD RECOVERY
      // ========================================

      if (
        event === 'PASSWORD_RECOVERY'
      ) {
        verificationRequestRef.current += 1;

        setUser(session.user);
        setAdmin(null);
        setOtpVerified(false);
        setPendingOtpEmail('');

        setPermissions([]);
        setPermissionsError(null);

        setLoading(false);

        return;
      }

      // ========================================
      // NEW LOGIN
      // ========================================

      // login() handles administrator verification
      // and OTP.
      if (event === 'SIGNED_IN') {
        verificationRequestRef.current += 1;

        setUser(session.user);
        setAdmin(null);
        setOtpVerified(false);

        setPendingOtpEmail(
          session.user.email || ''
        );

        setPermissions([]);
        setPermissionsError(null);

        setLoading(false);

        return;
      }

      // ========================================
      // TOKEN REFRESH
      // ========================================

      // Token refresh does not invalidate
      // an already verified OTP.
      if (event === 'TOKEN_REFRESHED') {
        setUser(session.user);
        return;
      }

      // ========================================
      // RESTORE SESSION
      // ========================================

      Promise.resolve().then(() => {
        if (mounted) {
          handleAuthChange(session);
        }
      });
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      handleAuthEvent
    );

    const restoreSession = async () => {
      try {
        const {
          data,
          error,
        } = await supabase.auth.getSession();

        if (!mounted) return;

        if (error) {
          throw error;
        }

        // An authentication event has already
        // started processing.
        if (
          verificationRequestRef.current > 0
        ) {
          return;
        }

        await handleAuthChange(
          data.session
        );

      } catch (error) {
        if (!mounted) return;

        console.error(
          'Session restoration failed:',
          error
        );

        verificationRequestRef.current += 1;

        clearAuthState();
        setLoading(false);
      }
    };

    restoreSession();

    return () => {
      mounted = false;

      verificationRequestRef.current += 1;

      subscription.unsubscribe();
    };
  }, [
    clearAuthState,
    handleAuthChange,
  ]);

  // ==========================================
  // LOGIN
  // ==========================================

  const login = async (
    email,
    password
  ) => {
    const normalizedEmail =
      String(email || '')
        .trim()
        .toLowerCase();

    if (
      !normalizedEmail ||
      typeof password !== 'string' ||
      !password
    ) {
      throw new Error(
        'Enter your email address and password.'
      );
    }

    verificationRequestRef.current += 1;

    setLoading(true);
    setOtpVerified(false);
    setAdmin(null);
    setPendingOtpEmail('');
    setPermissions([]);
    setPermissionsError(null);

    let authenticatedUser = null;
    let approvedAdmin = false;

    try {
      const {
        data,
        error,
      } =
        await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

      if (error) {
        throw new Error(
          error.message
        );
      }

      if (
        !data.user ||
        !data.session
      ) {
        throw new Error(
          'Unable to authenticate this account.'
        );
      }

      authenticatedUser = data.user;

      setUser(data.user);

      const adminProfile =
        await verifyAdmin(data.user);

      if (!adminProfile) {
        throw new Error(
          'This account is not authorised to access the administration portal.'
        );
      }

      if (
        adminProfile.status === 'pending'
      ) {
        throw new Error(
          'Your administrator account is awaiting approval from the CMS owner.'
        );
      }

      if (
        adminProfile.status === 'rejected'
      ) {
        throw new Error(
          'Your administrator access request has been rejected. Please contact the website owner.'
        );
      }

      if (
        adminProfile.status !== 'approved'
      ) {
        throw new Error(
          'Your administrator account is not currently authorised.'
        );
      }

      approvedAdmin = true;

      setPendingOtpEmail(
        data.user.email ||
        normalizedEmail
      );

      setAdmin(null);
      setOtpVerified(false);
      setPermissions([]);

      // OTP remains mandatory.
      await requestOtp();

      return {
        success: true,
        requiresOtp: true,
        user: data.user,
      };

    } catch (error) {
      console.error(
        'Administrator login failed:',
        error
      );

      if (!approvedAdmin) {
        await supabase.auth.signOut();
        clearAuthState();

      } else {
        setUser(authenticatedUser);
        setAdmin(null);
        setOtpVerified(false);

        setPendingOtpEmail(
          authenticatedUser?.email ||
          normalizedEmail
        );

        setPermissions([]);
      }

      throw error;

    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const logout = async () => {
    verificationRequestRef.current += 1;

    const {
      error,
    } = await supabase.auth.signOut();

    if (error) {
      throw new Error(
        error.message
      );
    }

    clearAuthState();
    setLoading(false);
  };

  // ==========================================
  // REQUEST PASSWORD RESET
  // ==========================================

  const resetPassword = async (
    email
  ) => {
    const normalizedEmail =
      String(email || '')
        .trim()
        .toLowerCase();

    if (!normalizedEmail) {
      throw new Error(
        'Enter your email address.'
      );
    }

    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !emailPattern.test(
        normalizedEmail
      )
    ) {
      throw new Error(
        'Enter a valid email address.'
      );
    }

    const redirectUrl =
      `${window.location.origin}/admin/reset-password`;

    const {
      data,
      error,
    } =
      await supabase.auth.resetPasswordForEmail(
        normalizedEmail,
        {
          redirectTo: redirectUrl,
        }
      );

    if (error) {
      console.error(
        'Password reset request failed:',
        error
      );

      throw new Error(
        error.message
      );
    }

    return {
      success: true,
      data,
    };
  };

  // ==========================================
  // UPDATE PASSWORD
  // ==========================================

  const updatePassword = async (
    newPassword
  ) => {
    if (
      typeof newPassword !== 'string' ||
      newPassword.length < 8
    ) {
      throw new Error(
        'Your password must contain at least 8 characters.'
      );
    }

    const {
      data: sessionData,
      error: sessionError,
    } =
      await supabase.auth.getSession();

    if (sessionError) {
      throw new Error(
        sessionError.message
      );
    }

    if (!sessionData?.session) {
      throw new Error(
        'Your password recovery session has expired. Please request a new reset link.'
      );
    }

    const {
      data,
      error,
    } =
      await supabase.auth.updateUser({
        password: newPassword,
      });

    if (error) {
      console.error(
        'Password update failed:',
        error
      );

      throw new Error(
        error.message
      );
    }

    if (data?.user) {
      setUser(data.user);
    }

    return data?.user;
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
    isAdmin &&
    admin?.role === 'owner'
  );

  // ==========================================
  // PERMISSION CHECKER
  // ==========================================

  const hasPermission = useCallback(
    (permission) => {
      if (!isAdmin) {
        return false;
      }

      // Owner has unrestricted access.
      if (admin?.role === 'owner') {
        return true;
      }

      return (
        Array.isArray(permissions) &&
        permissions.includes(permission)
      );
    },
    [
      isAdmin,
      admin,
      permissions,
    ]
  );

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
  const context =
    useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside an AuthProvider.'
    );
  }

  return context;
}