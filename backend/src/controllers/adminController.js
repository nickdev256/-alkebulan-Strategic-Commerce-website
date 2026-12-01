import { supabase } from '../config/supabase.js';

const REGISTRATION_REDIRECT =
  'https://www.alkebulan-global.com/admin/register';

const ALLOWED_ROLES = ['admin', 'editor'];

const ALLOWED_ADMIN_PERMISSIONS = new Set([
  'dashboard.view',

  'website.view',
  'website.manage',

  'services.view',
  'services.manage',

  'portfolio.view',
  'portfolio.manage',

  'team.view',
  'team.manage',
  'team.delete',

  'messages.view',

  'newsletter.view',
  'newsletter.manage',

  // Strategic Partners CMS permissions
  'partners.view',
  'partners.manage',

  'settings.manage',
]);

// ==========================================
// SHARED HELPERS
// ==========================================

const sendError = (res, status, message, extra = {}) => {
  return res.status(status).json({
    success: false,
    message,
    ...extra,
  });
};

const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const getAuthenticatedUser = async (req) => {
  const authorization = req.headers.authorization || '';

  if (!authorization.startsWith('Bearer ')) {
    throw new Error('AUTH_REQUIRED');
  }

  const accessToken = authorization.slice(7).trim();

  if (!accessToken) {
    throw new Error('AUTH_REQUIRED');
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(accessToken);

  if (error || !user) {
    throw new Error('INVALID_SESSION');
  }

  return user;
};

// Verify that the authenticated user is the approved owner.
const getOwner = async (req) => {
  const user = await getAuthenticatedUser(req);

  const {
    data: administrator,
    error,
  } = await supabase
    .from('admin_users')
    .select('id, email, full_name, role, status')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    console.error('Owner lookup failed:', error);
    throw new Error('ADMIN_LOOKUP_FAILED');
  }

  if (
    !administrator ||
    administrator.role !== 'owner' ||
    administrator.status !== 'approved'
  ) {
    throw new Error('OWNER_REQUIRED');
  }

  return { user, administrator };
};

const handleControllerError = (res, error, context) => {
  console.error(`${context}:`, error);

  switch (error.message) {
    case 'AUTH_REQUIRED':
      return sendError(
        res,
        401,
        'Authorization token is required.'
      );

    case 'INVALID_SESSION':
      return sendError(
        res,
        401,
        'Your session is invalid or expired. Please sign in again.'
      );

    case 'OWNER_REQUIRED':
      return sendError(
        res,
        403,
        'Only the approved CMS owner can perform this action.'
      );

    case 'ADMIN_LOOKUP_FAILED':
      return sendError(
        res,
        500,
        'Unable to verify administrator permissions.'
      );

    default:
      return sendError(
        res,
        500,
        'An unexpected server error occurred.'
      );
  }
};

// ==========================================
// REGISTER / COMPLETE ADMINISTRATOR PROFILE
// POST /api/admin/register
// ==========================================

// This endpoint verifies the Supabase access token.
//
// For an invited administrator:
// - The administrator profile already exists.
// - The invited user completes their name.
// - The existing role and pending status are preserved.
//
// For a new self-registration:
// - A new editor profile is created.
// - The account remains pending owner approval.
//
// The browser cannot choose its own role or status.

export const registerAdministratorProfile = async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);

    if (!user.email_confirmed_at) {
      return sendError(
        res,
        403,
        'Please verify your email address before completing registration.'
      );
    }

    const fullName = String(req.body?.full_name || '').trim();

    if (!fullName || fullName.length < 2) {
      return sendError(
        res,
        400,
        'Please provide your full name.'
      );
    }

    if (fullName.length > 150) {
      return sendError(
        res,
        400,
        'Your name is too long.'
      );
    }

    const normalizedEmail = String(user.email || '')
      .trim()
      .toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      return sendError(
        res,
        400,
        'A valid verified email address is required.'
      );
    }

    // Check whether an administrator profile already exists.
    const {
      data: existingAdministrator,
      error: lookupError,
    } = await supabase
      .from('admin_users')
      .select('id, email, full_name, role, status')
      .eq('id', user.id)
      .maybeSingle();

    if (lookupError) {
      console.error(
        'Registration lookup error:',
        lookupError
      );

      return sendError(
        res,
        500,
        'Unable to check your administrator registration.'
      );
    }

    // ======================================
    // INVITED ADMINISTRATOR
    // ======================================

    if (existingAdministrator) {
      const existingEmail = String(
        existingAdministrator.email || ''
      )
        .trim()
        .toLowerCase();

      // Ensure the verified Supabase account matches
      // the email on the administrator invitation.
      if (existingEmail !== normalizedEmail) {
        return sendError(
          res,
          403,
          'Your verified email does not match the administrator invitation.'
        );
      }

      if (
        !['admin', 'editor'].includes(
          existingAdministrator.role
        )
      ) {
        return sendError(
          res,
          403,
          'This account cannot complete administrator registration.'
        );
      }

      if (
        !['pending', 'approved'].includes(
          existingAdministrator.status
        )
      ) {
        return sendError(
          res,
          403,
          'This administrator account is not eligible for registration.'
        );
      }

      // Update only the full name.
      // Never accept role or status from the browser.
      const {
        data: administrator,
        error: updateError,
      } = await supabase
        .from('admin_users')
        .update({
          full_name: fullName,
        })
        .eq('id', user.id)
        .select(
          'id, email, full_name, role, status, created_at'
        )
        .single();

      if (updateError) {
        console.error(
          'Invited administrator profile update error:',
          updateError
        );

        return sendError(
          res,
          500,
          'Unable to complete your administrator profile.'
        );
      }

      return res.status(200).json({
        success: true,
        message:
          administrator.status === 'approved'
            ? 'Your administrator profile has been updated.'
            : 'Your profile is complete. Your account is awaiting owner approval.',
        administrator,
      });
    }

    // ======================================
    // NEW SELF-REGISTRATION
    // ======================================

    const {
      data: administrator,
      error: insertError,
    } = await supabase
      .from('admin_users')
      .insert({
        id: user.id,
        email: normalizedEmail,
        full_name: fullName,
        role: 'editor',
        status: 'pending',
      })
      .select(
        'id, email, full_name, role, status, created_at'
      )
      .single();

    if (insertError) {
      console.error(
        'Administrator registration insert error:',
        insertError
      );

      if (insertError.code === '23505') {
        return sendError(
          res,
          409,
          'An administrator profile already exists for this account.'
        );
      }

      return sendError(
        res,
        500,
        'Unable to create your administrator profile.'
      );
    }

    return res.status(201).json({
      success: true,
      message:
        'Registration completed. Your account is awaiting owner approval.',
      administrator,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      'Administrator registration error'
    );
  }
};

// ==========================================
// GET CURRENT ADMINISTRATOR PERMISSIONS
// GET /api/admin/permissions/me
// ==========================================

export const getMyPermissions = async (req, res) => {
  try {
    const administrator = req.admin;

    if (!administrator?.id) {
      return sendError(
        res,
        401,
        'Unable to identify the authenticated administrator.'
      );
    }

    // Owner automatically has all permissions.
    if (administrator.role === 'owner') {
      return res.status(200).json({
        success: true,
        role: 'owner',
        isOwner: true,
        permissions: [],
      });
    }

    const {
      data: permissionRecords,
      error,
    } = await supabase
      .from('admin_permissions')
      .select('permission')
      .eq('user_id', administrator.id);

    if (error) {
      console.error('Permission lookup failed:', error);

      return sendError(
        res,
        500,
        'Unable to retrieve administrator permissions.'
      );
    }

    return res.status(200).json({
      success: true,
      role: administrator.role,
      isOwner: false,
      permissions: (permissionRecords || []).map(
        (item) => item.permission
      ),
    });
  } catch (error) {
    console.error(
      'Get administrator permissions error:',
      error
    );

    return sendError(
      res,
      500,
      'An unexpected error occurred while retrieving permissions.'
    );
  }
};

// ==========================================
// INVITE ADMINISTRATOR
// POST /api/admin/invitations
//
// REQUIRED:
// email
// role
//
// FULL NAME IS NOT REQUIRED AT INVITATION STAGE.
// ==========================================

export const inviteAdministrator = async (req, res) => {
  try {
    const { user: inviter } = await getOwner(req);

    const { email, role } = req.body || {};

    const normalizedEmail = String(email || '')
      .trim()
      .toLowerCase();

    if (!normalizedEmail || !role) {
      return sendError(
        res,
        400,
        'Email address and administrator role are required.'
      );
    }

    if (!isValidEmail(normalizedEmail)) {
      return sendError(
        res,
        400,
        'Please provide a valid email address.'
      );
    }

    if (!ALLOWED_ROLES.includes(role)) {
      return sendError(
        res,
        400,
        'The selected administrator role is not permitted.'
      );
    }

    // Check for an existing administrator profile.
    const {
      data: existingAdministrator,
      error: lookupError,
    } = await supabase
      .from('admin_users')
      .select('id, email, status')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (lookupError) {
      console.error(
        'Administrator lookup failed:',
        lookupError
      );

      throw lookupError;
    }

    if (existingAdministrator) {
      return sendError(
        res,
        409,
        'This email already has an administrator record.'
      );
    }

    // Send Supabase invitation.
    // Only email and role are required from the owner.
    const {
      data: invitationData,
      error: invitationError,
    } = await supabase.auth.admin.inviteUserByEmail(
      normalizedEmail,
      {
        data: {
          invited_by: inviter.id,
          invited_role: role,
        },
        redirectTo: REGISTRATION_REDIRECT,
      }
    );

    if (invitationError) {
      console.error(
        'Supabase invitation error:',
        invitationError
      );

      return sendError(
        res,
        400,
        invitationError.message ||
          'Unable to send administrator invitation.'
      );
    }

    const invitedUser = invitationData?.user;

    if (!invitedUser?.id) {
      return sendError(
        res,
        500,
        'Supabase did not return the invited user account.'
      );
    }

    // Create the pending administrator profile.
    // full_name is completed by the invited user later.
    const {
      data: administrator,
      error: insertError,
    } = await supabase
      .from('admin_users')
      .insert({
        id: invitedUser.id,
        email: normalizedEmail,
        full_name: null,
        role,
        status: 'pending',
      })
      .select(
        'id, email, full_name, role, status, created_at'
      )
      .single();

    if (insertError) {
      console.error(
        'Administrator profile insert error:',
        insertError
      );

      // Clean up the Auth account if its profile
      // could not be created.
      const {
        error: cleanupError,
      } = await supabase.auth.admin.deleteUser(
        invitedUser.id
      );

      if (cleanupError) {
        console.error(
          'Invited user cleanup failed:',
          cleanupError
        );
      }

      return sendError(
        res,
        500,
        'The invitation could not be saved. Check the admin_users table and try again.'
      );
    }

    return res.status(201).json({
      success: true,
      message: 'Administrator invitation sent successfully.',
      administrator,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      'Invite administrator error'
    );
  }
};

// ==========================================
// GET PENDING ADMINISTRATORS
// GET /api/admin/pending
// ==========================================

export const getPendingAdministrators = async (req, res) => {
  try {
    await getOwner(req);

    const {
      data: administrators,
      error,
    } = await supabase
      .from('admin_users')
      .select(
        'id, email, full_name, role, status, created_at'
      )
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return res.status(200).json({
      success: true,
      administrators: administrators || [],
      count: administrators?.length || 0,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      'Get pending administrators error'
    );
  }
};

// ==========================================
// APPROVE ADMINISTRATOR
// PATCH /api/admin/:id/approve
// ==========================================

export const approveAdministrator = async (req, res) => {
  try {
    await getOwner(req);

    const administratorId = String(
      req.params.id || ''
    ).trim();

    const { role } = req.body || {};

    if (!administratorId) {
      return sendError(
        res,
        400,
        'Administrator ID is required.'
      );
    }

    if (!ALLOWED_ROLES.includes(role)) {
      return sendError(
        res,
        400,
        'Choose a valid administrator role: admin or editor.'
      );
    }

    const {
      data: existingAdministrator,
      error: lookupError,
    } = await supabase
      .from('admin_users')
      .select('id, email, full_name, role, status')
      .eq('id', administratorId)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (!existingAdministrator) {
      return sendError(
        res,
        404,
        'Administrator record was not found.'
      );
    }

    if (existingAdministrator.status !== 'pending') {
      return sendError(
        res,
        409,
        'This administrator request is no longer pending.'
      );
    }

    const {
      data: administrator,
      error: updateError,
    } = await supabase
      .from('admin_users')
      .update({
        role,
        status: 'approved',
      })
      .eq('id', administratorId)
      .eq('status', 'pending')
      .select(
        'id, email, full_name, role, status, created_at'
      )
      .maybeSingle();

    if (updateError) throw updateError;

    if (!administrator) {
      return sendError(
        res,
        409,
        'The request has already been processed.'
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Administrator approved successfully.',
      administrator,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      'Approve administrator error'
    );
  }
};

// ==========================================
// REJECT ADMINISTRATOR
// PATCH /api/admin/:id/reject
// ==========================================

export const rejectAdministrator = async (req, res) => {
  try {
    await getOwner(req);

    const administratorId = String(
      req.params.id || ''
    ).trim();

    if (!administratorId) {
      return sendError(
        res,
        400,
        'Administrator ID is required.'
      );
    }

    const {
      data: existingAdministrator,
      error: lookupError,
    } = await supabase
      .from('admin_users')
      .select('id, email, full_name, role, status')
      .eq('id', administratorId)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (!existingAdministrator) {
      return sendError(
        res,
        404,
        'Administrator record was not found.'
      );
    }

    if (existingAdministrator.status !== 'pending') {
      return sendError(
        res,
        409,
        'This administrator request is no longer pending.'
      );
    }

    const {
      data: administrator,
      error: updateError,
    } = await supabase
      .from('admin_users')
      .update({
        status: 'rejected',
      })
      .eq('id', administratorId)
      .eq('status', 'pending')
      .select(
        'id, email, full_name, role, status, created_at'
      )
      .maybeSingle();

    if (updateError) throw updateError;

    if (!administrator) {
      return sendError(
        res,
        409,
        'The request has already been processed.'
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Administrator request rejected successfully.',
      administrator,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      'Reject administrator error'
    );
  }
};// ==========================================
// SUPER ADMIN: LIST ADMINISTRATORS
// GET /api/admin/users
// ==========================================

export const getAdministrators = async (req, res) => {
  try {
    const {
      data: administrators,
      error,
    } = await supabase
      .from('admin_users')
      .select(
        'id, email, full_name, role, status, created_at'
      )
      .order('created_at', { ascending: false });

    if (error) throw error;

    return res.status(200).json({
      success: true,
      administrators: administrators || [],
      count: administrators?.length || 0,
    });
  } catch (error) {
    console.error(
      'Get administrators error:',
      error
    );

    return sendError(
      res,
      500,
      'Unable to retrieve administrators.'
    );
  }
};

// ==========================================
// SUPER ADMIN: GET ADMINISTRATOR PERMISSIONS
// GET /api/admin/users/:id/permissions
// ==========================================

export const getAdministratorPermissions = async (req, res) => {
  try {
    const administratorId = String(
      req.params.id || ''
    ).trim();

    if (!administratorId) {
      return sendError(
        res,
        400,
        'Administrator ID is required.'
      );
    }

    const {
      data: target,
      error: targetError,
    } = await supabase
      .from('admin_users')
      .select('id, role, status')
      .eq('id', administratorId)
      .maybeSingle();

    if (targetError) throw targetError;

    if (!target) {
      return sendError(
        res,
        404,
        'Administrator record was not found.'
      );
    }

    if (target.role === 'owner') {
      return sendError(
        res,
        403,
        'The Super Admin permissions cannot be changed.'
      );
    }

    if (target.status !== 'approved') {
      return sendError(
        res,
        400,
        'Permissions can only be viewed for approved administrators.'
      );
    }

    const {
      data: records,
      error,
    } = await supabase
      .from('admin_permissions')
      .select('permission')
      .eq('user_id', administratorId);

    if (error) throw error;

    return res.status(200).json({
      success: true,
      administratorId,
      permissions: (records || []).map(
        (record) => record.permission
      ),
    });
  } catch (error) {
    console.error(
      'Get administrator permissions error:',
      error
    );

    return sendError(
      res,
      500,
      'Unable to retrieve administrator permissions.'
    );
  }
};

// ==========================================
// SUPER ADMIN: UPDATE ADMINISTRATOR PERMISSIONS
// PUT /api/admin/users/:id/permissions
// ==========================================

export const updateAdministratorPermissions = async (req, res) => {
  try {
    const administratorId = String(
      req.params.id || ''
    ).trim();

    const submittedPermissions = req.body?.permissions;

    // Validate administrator ID.
    if (!administratorId) {
      return sendError(
        res,
        400,
        'Administrator ID is required.'
      );
    }

    // Validate request body.
    if (
      !Array.isArray(submittedPermissions) ||
      submittedPermissions.some(
        (permission) => typeof permission !== 'string'
      )
    ) {
      return sendError(
        res,
        400,
        'Permissions must be supplied as an array of permission names.'
      );
    }

    // Normalize permission names and remove duplicates.
    const permissions = [
      ...new Set(
        submittedPermissions.map((permission) =>
          permission.trim()
        )
      ),
    ];
console.log('[PERMISSION CHECK]', {
  partnersView: ALLOWED_ADMIN_PERMISSIONS.has('partners.view'),
  partnersManage: ALLOWED_ADMIN_PERMISSIONS.has('partners.manage'),
});
    // Validate permissions against the supported allowlist.
   const invalidPermissions = permissions.filter(
  (permission) =>
    !permission ||
    !ALLOWED_ADMIN_PERMISSIONS.has(permission)
);

    if (invalidPermissions.length > 0) {
      console.error(
        'Unrecognised administrator permissions:',
        invalidPermissions
      );

      return res.status(400).json({
        success: false,
        message: 'One or more permissions are not recognised.',
        invalidPermissions,
      });
    }

    // Find target administrator.
    const {
      data: target,
      error: targetError,
    } = await supabase
      .from('admin_users')
      .select('id, role, status')
      .eq('id', administratorId)
      .maybeSingle();

    if (targetError) {
      console.error(
        'Administrator lookup error:',
        targetError
      );

      throw targetError;
    }

    if (!target) {
      return sendError(
        res,
        404,
        'Administrator record was not found.'
      );
    }

    // Never modify owner permissions.
    if (target.role === 'owner') {
      return sendError(
        res,
        403,
        'The Super Admin permissions cannot be changed.'
      );
    }

    // Only admin and editor accounts can receive permissions.
    if (!ALLOWED_ROLES.includes(target.role)) {
      return sendError(
        res,
        400,
        'Permissions can only be assigned to admin or editor accounts.'
      );
    }

    // Only approved administrators receive permissions.
    if (target.status !== 'approved') {
      return sendError(
        res,
        400,
        'Permissions can only be assigned to approved administrators.'
      );
    }

    // Read existing permissions.
    const {
      data: currentRecords,
      error: readError,
    } = await supabase
      .from('admin_permissions')
      .select('id, permission')
      .eq('user_id', administratorId);

    if (readError) {
      console.error(
        'Existing permissions lookup error:',
        readError
      );

      throw readError;
    }

    const current = currentRecords || [];

    const currentNames = new Set(
      current.map((record) => record.permission)
    );

    const requestedNames = new Set(permissions);

    // Identify permissions to grant.
    const toInsert = permissions
      .filter(
        (permission) => !currentNames.has(permission)
      )
      .map((permission) => ({
        user_id: administratorId,
        permission,
        granted_by: req.admin.id,
      }));

    // Identify permissions to revoke.
    const toDelete = current
      .filter(
        (record) => !requestedNames.has(record.permission)
      )
      .map((record) => record.id);

    // Insert newly granted permissions.
    if (toInsert.length > 0) {
      const {
        error: insertError,
      } = await supabase
        .from('admin_permissions')
        .insert(toInsert);

      if (insertError) {
        console.error(
          'Permission insertion error:',
          insertError
        );

        throw insertError;
      }
    }

    // Delete revoked permissions.
    if (toDelete.length > 0) {
      const {
        error: deleteError,
      } = await supabase
        .from('admin_permissions')
        .delete()
        .in('id', toDelete);

      if (deleteError) {
        console.error(
          'Permission deletion error:',
          deleteError
        );

        return sendError(
          res,
          500,
          'New permissions were saved, but some removed permissions could not be cleared. Please retry.'
        );
      }
    }

    console.log(
      'Administrator permissions updated successfully:',
      {
        administratorId,
        permissions,
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Administrator permissions updated successfully.',
      administratorId,
      permissions,
    });

  } catch (error) {
    console.error(
      'Update administrator permissions error:',
      error
    );

    return sendError(
      res,
      500,
      'Unable to update administrator permissions.'
    );
  }
};