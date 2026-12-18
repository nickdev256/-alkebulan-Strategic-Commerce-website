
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

const REQUEST_TIMEOUT = 60000;

// ==========================================
// BACKEND REQUEST HELPER
// ==========================================

const adminApiRequest = async (
  endpoint,
  accessToken,
  options = {}
) => {
  if (!accessToken) {
    throw new Error('Authentication token is missing.');
  }

  const controller = new AbortController();

  const timeoutId = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT
  );

  try {
    const method = (options.method || 'GET').toUpperCase();
    const isGet = method === 'GET';

    const separator = endpoint.includes('?') ? '&' : '?';

    const requestUrl = isGet
      ? `${API_URL}${endpoint}${separator}_=${Date.now()}`
      : `${API_URL}${endpoint}`;

    const response = await fetch(requestUrl, {
      ...options,
      method,
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...options.headers,
      },
    });

    if (response.status === 304) {
      const error = new Error(
        'The server returned a cached response. Please retry.'
      );

      error.status = 304;
      throw error;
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

        const error = new Error(
          'The server returned an invalid response.'
        );

        error.status = response.status;
        throw error;
      }
    }

    if (!response.ok || !result?.success) {
      const error = new Error(
        result?.message ||
        `Request failed with status ${response.status}.`
      );

      error.status = response.status;
      error.code = result?.code;

      throw error;
    }

    return result;
  } catch (error) {
    if (error.name === 'AbortError') {
      const timeoutError = new Error(
        'The administrator server took too long to respond. Please try again.'
      );

      timeoutError.code = 'REQUEST_TIMEOUT';
      throw timeoutError;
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

  // Prevent outdated authentication requests from updating state.
  const verificationRequestRef = useRef(0);

  // Deduplicate simultaneous OTP status requests.
  const statusChecksRef = useRef(new Map());

  // Cache only successful OTP verification for the current in-memory login.
  // This survives access-token refreshes but is cleared on sign-out/new login.
  const verifiedSessionsRef = useRef(new Set());

  // Prevent older permission requests from overwriting newer results.
  const permissionRequestRef = useRef(0);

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
    verifiedSessionsRef.current.clear();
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
  // CHECK OTP STATUS
  // ==========================================

  const checkOtpStatus = useCallback(
    async (accessToken, userId) => {
      if (!accessToken) {
        throw new Error(
          'Authentication token is missing.'
        );
      }

      // A successful result remains valid across Supabase token refreshes
      // because the backend verification is bound to the same login session.
      if (userId && verifiedSessionsRef.current.has(userId)) {
        return true;
      }

      // Reuse an existing request for the same token.
      const existingRequest =
        statusChecksRef.current.get(accessToken);

      if (existingRequest) {
        return existingRequest;
      }

      const statusRequest = adminApiRequest(
        '/api/admin/auth/otp/status',
        accessToken
      ).then((result) => {
        const verified =
          result.verified === true ||
          result.data?.verified === true;

        // Cache only true. A false result must be checked again after OTP entry.
        if (verified && userId) {
          verifiedSessionsRef.current.add(userId);
        }

        return verified;
      });

      statusChecksRef.current.set(
        accessToken,
        statusRequest
      );

      try {
        return await statusRequest;
      } finally {
        if (
          statusChecksRef.current.get(accessToken) ===
          statusRequest
        ) {
          statusChecksRef.current.delete(accessToken);
        }
      }
    },
    []
  );

  // ==========================================
  // RESTORE ALREADY VERIFIED SESSION
  // ==========================================

  const restoreVerifiedSession = useCallback(
    async (session) => {
      if (!session?.user || !session?.access_token) {
        return false;
      }

      const verified = await checkOtpStatus(
        session.access_token,
        session.user.id
      );

      if (!verified) {
        return false;
      }

      const adminProfile = await verifyAdmin(
        session.user
      );

      if (
        !adminProfile ||
        adminProfile.id !== session.user.id ||
        adminProfile.status !== 'approved'
      ) {
        throw new Error(
          'Your administrator account is not approved.'
        );
      }

      verifiedSessionsRef.current.add(session.user.id);
      setUser(session.user);
      setAdmin(adminProfile);
      setOtpVerified(true);
      setPendingOtpEmail('');

      try {
        await fetchPermissions(
          session.access_token,
          adminProfile.role
        );
      } catch (error) {
        console.error(
          'Permission loading failed after OTP verification:',
          error
        );
      }

      return true;
    },
    [
      checkOtpStatus,
      verifyAdmin,
      fetchPermissions,
    ]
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

    try {
      const result = await adminApiRequest(
        '/api/admin/auth/otp/request',
        session.access_token,
        {
          method: 'POST',
        }
      );

      verifiedSessionsRef.current.delete(session.user.id);
      setUser(session.user);
      setPendingOtpEmail(session.user.email || '');
      setOtpVerified(false);
      setAdmin(null);
      setPermissions([]);
      setPermissionsError(null);

      return result;
    } catch (requestError) {
      // The backend confirms that this exact session
      // has already completed OTP verification.
      if (requestError.code === 'ALREADY_VERIFIED') {
        const restored = await restoreVerifiedSession(
          session
        );

        if (restored) {
          return {
            success: true,
            alreadyVerified: true,
          };
        }
      }

      throw requestError;
    }
  }, [restoreVerifiedSession]);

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

      // Verify the OTP against the backend.
      try {
        await adminApiRequest(
          '/api/admin/auth/otp/verify',
          session.access_token,
          {
            method: 'POST',
            body: JSON.stringify({
              otp: normalizedCode,
            }),
          }
        );
      } catch (verificationError) {
        if (
          verificationError.code === 'ALREADY_VERIFIED'
        ) {
          const restored = await restoreVerifiedSession(
            session
          );

          if (restored) {
            return {
              success: true,
              alreadyVerified: true,
            };
          }
        }

        throw verificationError;
      }

      // Confirm the administrator profile.
      const adminProfile = await verifyAdmin(
        session.user
      );

      if (
        !adminProfile ||
        adminProfile.id !== session.user.id ||
        adminProfile.status !== 'approved'
      ) {
        throw new Error(
          'Your administrator account is not approved.'
        );
      }

      // OTP successfully verified for this Supabase login session.
      verifiedSessionsRef.current.add(session.user.id);
      setUser(session.user);
      setAdmin(adminProfile);
      setOtpVerified(true);
      setPendingOtpEmail('');

      statusChecksRef.current.clear();

      // Load permissions without undoing successful OTP.
      try {
        await fetchPermissions(
          session.access_token,
          adminProfile.role
        );
      } catch (permissionError) {
        console.error(
          'OTP succeeded, but permissions could not be loaded:',
          permissionError
        );
      }

      return {
        success: true,
        user: session.user,
        admin: adminProfile,
      };
    },
    [
      verifyAdmin,
      fetchPermissions,
      restoreVerifiedSession,
    ]
  );

  // ==========================================
  // PROCESS RESTORED AUTHENTICATION SESSION
  // ==========================================

  const handleAuthChange = useCallback(
    async (session) => {
      const currentRequest =
        ++verificationRequestRef.current;

      // No authenticated session.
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
        // Step 1: Retrieve administrator profile.
        const adminProfile = await verifyAdmin(
          session.user
        );

        // Ignore outdated requests.
        if (
          currentRequest !== verificationRequestRef.current
        ) {
          return;
        }

        // Step 2: Confirm administrator approval.
        if (
          !adminProfile ||
          adminProfile.id !== session.user.id ||
          adminProfile.status !== 'approved'
        ) {
          setAdmin(null);
          setOtpVerified(false);
          setPendingOtpEmail('');
          setPermissions([]);
          return;
        }

        setPendingOtpEmail(
          session.user.email || ''
        );

        // Step 3: Check OTP for this exact Supabase session.
        const verified = await checkOtpStatus(
          session.access_token,
          session.user.id
        );

        // Ignore outdated requests.
        if (
          currentRequest !== verificationRequestRef.current
        ) {
          return;
        }

        // Step 4: If not verified, keep OTP required.
        if (!verified) {
          setAdmin(null);
          setOtpVerified(false);
          setPermissions([]);
          return;
        }

        // Step 5: Restore the verified administrator.
        setAdmin(adminProfile);
        setOtpVerified(true);
        setPendingOtpEmail('');

        // Authentication is complete now. Do not keep the entire admin
        // application on the session-checking screen while permissions load.
        if (currentRequest === verificationRequestRef.current) {
          setLoading(false);
        }

        // Step 6: Restore permissions in the background.
        try {
          await fetchPermissions(
            session.access_token,
            adminProfile.role
          );
        } catch (permissionError) {
          console.error(
            'Permission loading failed:',
            permissionError
          );
        }
      } catch (error) {
        console.error(
          'Administrator authentication error:',
          error
        );

        if (
          currentRequest === verificationRequestRef.current
        ) {
          setAdmin(null);
          setOtpVerified(false);
          setPermissions([]);
          setPermissionsError(error.message);
        }
      } finally {
        if (
          currentRequest === verificationRequestRef.current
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

    // Handle Supabase authentication events.
    const handleAuthEvent = (event, session) => {
      if (!mounted) return;

      // Initial session restoration is handled below.
      if (event === 'INITIAL_SESSION') {
        return;
      }

      // Logout.
      if (event === 'SIGNED_OUT' || !session?.user) {
        verificationRequestRef.current += 1;

        clearAuthState();
        setLoading(false);
        return;
      }

      // Password recovery.
      if (event === 'PASSWORD_RECOVERY') {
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

      // A fresh sign-in requires OTP.
      if (event === 'SIGNED_IN') {
        verificationRequestRef.current += 1;
        statusChecksRef.current.clear();
        verifiedSessionsRef.current.clear();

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

      // A token refresh does not mean a new login.
      // Preserve the existing OTP verification state.
      if (event === 'TOKEN_REFRESHED') {
        setUser(session.user);
        return;
      }

      // Profile updates do not create a new login session and must not
      // restart OTP verification or the full session-restoration sequence.
      if (event === 'USER_UPDATED') {
        setUser(session.user);
      }
    };

    // Subscribe to Supabase authentication changes.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      handleAuthEvent
    );

    // ========================================
    // RESTORE CURRENT SESSION
    // ========================================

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

        // Restore the session every time this effect
        // is initialized. This also supports React Strict Mode.
        await handleAuthChange(data.session);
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

      // Invalidate pending authentication requests.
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

  const login = async (email, password) => {
    const normalizedEmail = String(email || '')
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

    // Invalidate earlier requests.
    verificationRequestRef.current += 1;
    statusChecksRef.current.clear();

    setLoading(true);
    setUser(null);
    setOtpVerified(false);
    setAdmin(null);
    setPendingOtpEmail('');
    setPermissions([]);
    setPermissionsError(null);

    let authenticatedUser = null;
    let approvedAdmin = false;

    try {
      // Step 1: Authenticate with Supabase.
      const {
        data,
        error,
      } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        throw new Error(error.message);
      }

      if (!data.user || !data.session) {
        throw new Error(
          'Unable to authenticate this account.'
        );
      }

      authenticatedUser = data.user;

      setUser(data.user);

      // Step 2: Verify administrator profile.
      const adminProfile = await verifyAdmin(
        data.user
      );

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

      approvedAdmin = true;

      setPendingOtpEmail(
        data.user.email || normalizedEmail
      );

      setAdmin(null);
      setOtpVerified(false);
      setPermissions([]);

      // Step 3: Request OTP for this login session.
      const otpResult = await requestOtp();

      return {
        success: true,
        requiresOtp: !otpResult?.alreadyVerified,
        alreadyVerified: Boolean(
          otpResult?.alreadyVerified
        ),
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
        // Keep the authenticated session so that the
        // administrator can retry an OTP request.
        setUser(authenticatedUser);
        setAdmin(null);
        setOtpVerified(false);

        setPendingOtpEmail(
          authenticatedUser?.email || normalizedEmail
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
    statusChecksRef.current.clear();

    const { error } = await supabase.auth.signOut();

    if (error) {
      throw new Error(error.message);
    }

    clearAuthState();
    setLoading(false);
  };

  // ==========================================
  // REQUEST PASSWORD RESET
  // ==========================================

  const resetPassword = async (email) => {
    const normalizedEmail = String(email || '')
      .trim()
      .toLowerCase();

    if (!normalizedEmail) {
      throw new Error('Enter your email address.');
    }

    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      throw new Error('Enter a valid email address.');
    }

    const redirectUrl =
      `${window.location.origin}/admin/reset-password`;

    const { data, error } =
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

      throw new Error(error.message);
    }

    return {
      success: true,
      data,
    };
  };

  // ==========================================
  // UPDATE PASSWORD
  // ==========================================

  const updatePassword = async (newPassword) => {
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
    } = await supabase.auth.getSession();

    if (sessionError) {
      throw new Error(sessionError.message);
    }

    if (!sessionData?.session) {
      throw new Error(
        'Your password recovery session has expired. Please request a new reset link.'
      );
    }

    const { data, error } =
      await supabase.auth.updateUser({
        password: newPassword,
      });

    if (error) {
      console.error(
        'Password update failed:',
        error
      );

      throw new Error(error.message);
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

      // Owner has unrestricted CMS permissions.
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
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside an AuthProvider.'
    );
  }

  return context;
}
