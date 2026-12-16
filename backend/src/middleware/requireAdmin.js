
import { supabase } from '../config/supabase.js';

// ==========================================
// GET SUPABASE SESSION ID
// ==========================================

const getSessionId = (token) => {
  try {
    const parts = token.split('.');

    if (parts.length !== 3) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(parts[1], 'base64url').toString('utf8')
    );

    const sessionId = payload.session_id;

    // Supabase session IDs should be UUIDs.
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    return typeof sessionId === 'string' &&
      uuidPattern.test(sessionId)
      ? sessionId
      : null;
  } catch {
    return null;
  }
};

// ==========================================
// SHARED ADMIN AUTHENTICATION
//
// Verifies:
// 1. Supabase access token
// 2. Authenticated user
// 3. Administrator profile
// 4. Approved administrator status
// 5. Registered email ownership
//
// Does NOT require OTP.
// Used by OTP endpoints.
// ==========================================

const authenticateAdmin = async (req, res) => {
  const authorization = req.headers.authorization || '';

  if (!authorization.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });

    return false;
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Authentication token is missing.',
    });

    return false;
  }

  // Verify the token with Supabase.
  const { data: authData, error: authError } =
    await supabase.auth.getUser(token);

  if (authError || !authData?.user) {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired session.',
    });

    return false;
  }

  const authenticatedUser = authData.user;

  // Extract the verified login session identifier.
  const sessionId = getSessionId(token);

  if (!sessionId) {
    res.status(401).json({
      success: false,
      message: 'Invalid administrator login session.',
    });

    return false;
  }

  // Retrieve administrator profile.
  const { data: admin, error: adminError } = await supabase
    .from('admin_users')
    .select('id, email, full_name, role, status')
    .eq('id', authenticatedUser.id)
    .maybeSingle();

  if (adminError) {
    console.error('Admin lookup failed:', adminError);

    res.status(500).json({
      success: false,
      message: 'Could not verify administrator access.',
    });

    return false;
  }

  if (!admin) {
    res.status(403).json({
      success: false,
      message: 'This account is not registered as an administrator.',
    });

    return false;
  }

  // Only approved administrators can continue.
  if (admin.status !== 'approved') {
    res.status(403).json({
      success: false,
      message: 'Your administrator account is not approved.',
    });

    return false;
  }

  // Confirm registered email matches authenticated email.
  const authenticatedEmail =
    authenticatedUser.email?.trim().toLowerCase();

  const registeredEmail =
    admin.email?.trim().toLowerCase();

  if (
    !authenticatedEmail ||
    !registeredEmail ||
    authenticatedEmail !== registeredEmail
  ) {
    res.status(403).json({
      success: false,
      message: 'Administrator account verification failed.',
    });

    return false;
  }

  // Validate administrator role.
  if (!['owner', 'admin', 'editor'].includes(admin.role)) {
    res.status(403).json({
      success: false,
      message: 'You do not have permission to access this resource.',
    });

    return false;
  }

  // Attach verified identity to the request.
  req.user = authenticatedUser;
  req.admin = admin;
  req.accessToken = token;
  req.sessionId = sessionId;

  return true;
};

// ==========================================
// AUTHENTICATED ADMINISTRATOR
//
// Does NOT require OTP.
// ONLY use for:
// - OTP request
// - OTP verification
// - OTP status
// ==========================================

export const requireAuthenticatedAdmin = async (
  req,
  res,
  next
) => {
  try {
    const authenticated = await authenticateAdmin(req, res);

    if (!authenticated) {
      return;
    }

    return next();
  } catch (error) {
    console.error(
      'Administrator authentication error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Administrator authentication failed.',
    });
  }
};

// ==========================================
// REQUIRE VERIFIED EMAIL OTP
//
// Every protected administrator API
// must use this middleware.
// ==========================================

export const requireAdmin = async (req, res, next) => {
  try {
    // First verify Supabase identity and admin approval.
    const authenticated = await authenticateAdmin(req, res);

    if (!authenticated) {
      return;
    }

    // Find a successfully verified OTP belonging
    // to this exact user and login session.
    const { data: otpRecord, error: otpError } = await supabase
      .from('admin_login_otp')
      .select('id')
      .eq('user_id', req.user.id)
      .eq('session_id', req.sessionId)
      .not('verified_at', 'is', null)
      .limit(1)
      .maybeSingle();

    if (otpError) {
      console.error(
        'OTP verification lookup failed:',
        otpError
      );

      return res.status(500).json({
        success: false,
        message: 'Could not verify email authentication.',
      });
    }

    // No verified OTP means no administrator API access.
    if (!otpRecord) {
      return res.status(403).json({
        success: false,
        code: 'OTP_REQUIRED',
        message:
          'Email verification is required before accessing the CMS.',
      });
    }

    // OTP verified for this exact login session.
    return next();

  } catch (error) {
    console.error(
      'Admin OTP middleware error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Administrator authentication failed.',
    });
  }
};

// ==========================================
// REQUIRE ADMINISTRATOR OR OWNER
//
// Use AFTER requireAdmin.
// ==========================================

export const requireAdminOrOwner = (req, res, next) => {
  if (
    !req.admin ||
    !['owner', 'admin'].includes(req.admin.role)
  ) {
    return res.status(403).json({
      success: false,
      message: 'Owner or administrator permission required.',
    });
  }

  return next();
};

// ==========================================
// REQUIRE SUPER ADMIN / OWNER
//
// Use AFTER requireAdmin.
// ==========================================

export const requireOwner = (req, res, next) => {
  if (!req.admin || req.admin.role !== 'owner') {
    return res.status(403).json({
      success: false,
      message: 'Super Admin permission required.',
    });
  }

  return next();
};

// ==========================================
// REQUIRE A SPECIFIC PERMISSION
//
// Use AFTER requireAdmin.
// ==========================================

export const requirePermission = (permission) => {
  return async (req, res, next) => {
    try {
      if (!req.admin || !req.user) {
        return res.status(401).json({
          success: false,
          message: 'Administrator authentication required.',
        });
      }

      // Validate permission before checking access.
      if (
        !permission ||
        typeof permission !== 'string' ||
        !permission.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: 'A valid permission is required.',
        });
      }

      // Owner has all administrator permissions.
      if (req.admin.role === 'owner') {
        return next();
      }

      const {
        data: assignedPermission,
        error,
      } = await supabase
        .from('admin_permissions')
        .select('id')
        .eq('user_id', req.admin.id)
        .eq('permission', permission)
        .maybeSingle();

      if (error) {
        console.error(
          'Permission verification failed:',
          error
        );

        return res.status(500).json({
          success: false,
          message: 'Could not verify user permissions.',
        });
      }

      if (!assignedPermission) {
        return res.status(403).json({
          success: false,
          code: 'PERMISSION_DENIED',
          permission,
          message:
            `You do not have permission to perform this action: ${permission}`,
        });
      }

      return next();

    } catch (error) {
      console.error(
        'Permission middleware error:',
        error
      );

      return res.status(500).json({
        success: false,
        message: 'Permission verification failed.',
      });
    }
  };
};
