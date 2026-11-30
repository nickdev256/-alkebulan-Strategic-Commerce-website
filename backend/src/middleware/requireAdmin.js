
import { supabase } from '../config/supabase.js';

// ==========================================
// VERIFY APPROVED ADMINISTRATOR
// ==========================================

export const requireAdmin = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token is missing.',
      });
    }

    // Verify access token with Supabase.
    const {
      data: authData,
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !authData?.user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session.',
      });
    }

    const authenticatedUser = authData.user;

    // Find corresponding administrator record.
    const {
      data: admin,
      error: adminError,
    } = await supabase
      .from('admin_users')
      .select('id, email, full_name, role, status')
      .eq('id', authenticatedUser.id)
      .maybeSingle();

    if (adminError) {
      console.error('Admin lookup failed:', adminError);

      return res.status(500).json({
        success: false,
        message: 'Could not verify administrator access.',
      });
    }

    // Confirm account exists and is approved.
    if (!admin || admin.status !== 'approved') {
      return res.status(403).json({
        success: false,
        message: 'Your administrator account is not approved.',
      });
    }

    // Verify authenticated email matches admin record.
    if (
      !authenticatedUser.email ||
      !admin.email ||
      authenticatedUser.email.trim().toLowerCase() !==
        admin.email.trim().toLowerCase()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Administrator account verification failed.',
      });
    }

    // Allow recognised roles only.
    if (!['owner', 'admin', 'editor'].includes(admin.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource.',
      });
    }

    // Attach verified identity to request.
    req.user = authenticatedUser;
    req.admin = admin;

    return next();
  } catch (error) {
    console.error('Administrator authentication error:', error);

    return res.status(500).json({
      success: false,
      message: 'Administrator authentication failed.',
    });
  }
};

// ==========================================
// REQUIRE OWNER OR ADMIN
// ==========================================

export const requireAdminOrOwner = (req, res, next) => {
  if (!req.admin || !['owner', 'admin'].includes(req.admin.role)) {
    return res.status(403).json({
      success: false,
      message: 'Owner or administrator permission required.',
    });
  }

  return next();
};

// ==========================================
// REQUIRE SUPER ADMIN / OWNER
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
// ==========================================

export const requirePermission = (permission) => {
  return async (req, res, next) => {
    try {
      if (!req.admin) {
        return res.status(401).json({
          success: false,
          message: 'Administrator authentication required.',
        });
      }

      // Super Admin automatically has every permission.
      if (req.admin.role === 'owner') {
        return next();
      }

      if (!permission || typeof permission !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'A valid permission is required.',
        });
      }

      // Check whether the user has been assigned this permission.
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
        console.error('Permission verification failed:', error);

        return res.status(500).json({
          success: false,
          message: 'Could not verify user permissions.',
        });
      }

      if (!assignedPermission) {
        return res.status(403).json({
          success: false,
          message: `You do not have permission to perform this action: ${permission}`,
        });
      }

      return next();
    } catch (error) {
      console.error('Permission middleware error:', error);

      return res.status(500).json({
        success: false,
        message: 'Permission verification failed.',
      });
    }
  };
};
