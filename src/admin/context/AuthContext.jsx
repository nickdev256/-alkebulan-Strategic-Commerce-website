
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { supabase } from '../../lib/supabase';

const AuthContext = createContext(null);

// ==========================================
// BACKEND API URL
// ==========================================

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/$/, '');

// ==========================================
// AUTH PROVIDER
// ==========================================

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const [permissions, setPermissions] = useState([]);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [permissionsError, setPermissionsError] = useState(null);

  // ==========================================
  // CLEAR AUTHENTICATION STATE
  // ==========================================

  const clearAuthState = useCallback(() => {
    setUser(null);
    setAdmin(null);
    setPermissions([]);
    setPermissionsError(null);
    setPermissionsLoading(false);
  }, []);

  // ==========================================
  // VERIFY ADMINISTRATOR PROFILE
  // ==========================================

  const verifyAdmin = useCallback(async (authUser) => {
    if (!authUser?.id) {
      setAdmin(null);
      setPermissions([]);
      return null;
    }

    const { data, error } = await supabase
      .from('admin_users')
      .select('id, email, full_name, role, status, created_at')
      .eq('id', authUser.id)
      .maybeSingle();

    if (error) {
      console.error('Admin verification failed:', error);

      setAdmin(null);
      setPermissions([]);

      throw new Error(
        'Unable to verify administrator access.'
      );
    }

    if (!data) {
      setAdmin(null);
      setPermissions([]);
      return null;
    }

    // Only approved administrators can access the CMS.
    if (data.status !== 'approved') {
      setAdmin(null);
      setPermissions([]);
      return data;
    }

    setAdmin(data);

    return data;
  }, []);

  // ==========================================
  // FETCH ADMINISTRATOR PERMISSIONS
  // ==========================================

  const fetchPermissions = useCallback(async (accessToken, role) => {
    if (!accessToken) {
      setPermissions([]);
      setPermissionsError('Authentication token is missing.');
      setPermissionsLoading(false);

      throw new Error('Authentication token is missing.');
    }

    setPermissionsLoading(true);
    setPermissionsError(null);

    try {
      // Owner automatically has all permissions.
      // Individual permissions are not required.
      if (role === 'owner') {
        setPermissions([]);
        return [];
      }

      const response = await fetch(
        `${API_URL}/api/admin/permissions/me`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      let result;

      try {
        result = await response.json();
      } catch {
        throw new Error(
          'The server returned an invalid permissions response.'
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
          'Unable to retrieve administrator permissions.'
        );
      }

      const assignedPermissions = Array.isArray(result.permissions)
        ? result.permissions
        : [];

      setPermissions(assignedPermissions);

      return assignedPermissions;

    } catch (error) {
      console.error('Permission loading failed:', error);

      // Fail closed: never grant permissions when
      // the backend cannot verify them.
      setPermissions([]);
      setPermissionsError(error.message);

      throw error;

    } finally {
      setPermissionsLoading(false);
    }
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

      setUser(session.user);
      setAdmin(null);
      setPermissions([]);
      setPermissionsError(null);

      try {
        const adminProfile = await verifyAdmin(session.user);

        if (!mounted || currentRequest !== verificationRequest) {
          return;
        }

        // Account has no administrator profile.
        // It may be in the registration process.
        if (!adminProfile) {
          setAdmin(null);
          setPermissions([]);
          return;
        }

        // Pending or rejected administrators cannot access CMS.
        if (adminProfile.status !== 'approved') {
          setAdmin(null);
          setPermissions([]);
          return;
        }

        // Load individual permissions for admin/editor.
        await fetchPermissions(
          session.access_token,
          adminProfile.role
        );

      } catch (error) {
        console.error(
          'Administrator authentication error:',
          error
        );

        if (mounted && currentRequest === verificationRequest) {
          setAdmin(null);
          setPermissions([]);
          setPermissionsError(error.message);
        }

      } finally {
        if (mounted && currentRequest === verificationRequest) {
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

      // Defer Supabase/database operations outside
      // the synchronous auth-state callback.
      Promise.resolve().then(() => {
        if (mounted) {
          return handleAuthChange(session);
        }
      });
    });

    // Also check an existing session when the app starts.
    // This covers sessions already stored before the listener.
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.error('Session retrieval failed:', error);
        clearAuthState();
        setLoading(false);
        return;
      }

      // The listener may already be processing a newer session.
      if (verificationRequest > 0) return;

      handleAuthChange(data.session);
    });

    return () => {
      mounted = false;
      verificationRequest += 1;
      subscription.unsubscribe();
    };
  }, [verifyAdmin, fetchPermissions, clearAuthState]);

  // ==========================================
  // LOGIN
  // ==========================================

  const login = async (email, password) => {
    const normalizedEmail = email.trim().toLowerCase();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data.user || !data.session) {
      await supabase.auth.signOut();

      clearAuthState();

      throw new Error(
        'Unable to authenticate this account.'
      );
    }

    setUser(data.user);

    try {
      const adminProfile = await verifyAdmin(data.user);

      if (!adminProfile) {
        throw new Error(
          'This account is not authorised to access the administration portal.'
        );
      }

      if (adminProfile.status === 'pending') {
        throw new Error(
          'Your email is verified, but your administrator account is awaiting approval from the CMS owner.'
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

      await fetchPermissions(
        data.session.access_token,
        adminProfile.role
      );

      setUser(data.user);
      setAdmin(adminProfile);

      return {
        user: data.user,
        admin: adminProfile,
      };

    } catch (error) {
      await supabase.auth.signOut();

      clearAuthState();

      throw error;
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
    if (!isAdmin) return false;

    // Owner automatically has all permissions.
    if (admin?.role === 'owner') return true;

    return permissions.includes(permission);
  }, [isAdmin, admin, permissions]);

  // ==========================================
  // CONTEXT VALUE
  // ==========================================

  const value = {
    user,
    admin,
    loading,

    permissions,
    permissionsLoading,
    permissionsError,

    isAuthenticated: isAdmin,
    isAdmin,
    isOwner,

    hasPermission,

    login,
    logout,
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
