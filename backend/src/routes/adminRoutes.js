
import express from 'express';

import {
  registerAdministratorProfile,
  inviteAdministrator,
  getPendingAdministrators,
  approveAdministrator,
  rejectAdministrator,
  getMyPermissions,
  getAdministrators,
  getAdministratorPermissions,
  updateAdministratorPermissions,
} from '../controllers/adminController.js';

import {
  requireAdmin,
  requireOwner,
} from '../middleware/requireAdmin.js';

const router = express.Router();

// ==========================================
// PUBLIC ROUTES WITH CONTROLLER AUTHENTICATION
// ==========================================

// Registration requires a valid Supabase access token.
// The controller verifies the token and confirmed email.
router.post(
  '/register',
  registerAdministratorProfile
);

// Approved administrators can retrieve their own permissions.
// Keep this BEFORE the owner-only middleware.
router.get(
  '/permissions/me',
  requireAdmin,
  getMyPermissions
);

// ==========================================
// OWNER-ONLY ROUTES
// All routes below require an approved Super Admin.
// ==========================================

router.use(requireAdmin, requireOwner);

// Administrator listing
router.get(
  '/users',
  getAdministrators
);

// Retrieve an administrator's permissions
router.get(
  '/users/:id/permissions',
  getAdministratorPermissions
);

// Update an administrator's permissions
router.put(
  '/users/:id/permissions',
  updateAdministratorPermissions
);

// Invite an administrator
router.post(
  '/invitations',
  inviteAdministrator
);

// View pending administrator registrations
router.get(
  '/pending',
  getPendingAdministrators
);

// Approve an administrator
router.patch(
  '/:id/approve',
  approveAdministrator
);

// Reject an administrator
router.patch(
  '/:id/reject',
  rejectAdministrator
);

export default router;
