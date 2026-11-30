
import express from 'express';

// ==========================================
// CONTROLLER IMPORTS
// ==========================================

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
  requestAdminOtp,
  verifyAdminOtp,
  getAdminOtpStatus,
} from '../controllers/adminOtpController.js';

// ==========================================
// MIDDLEWARE IMPORTS
// ==========================================

import {
  requireAdmin,
  requireOwner,
  requireAuthenticatedAdmin,
} from '../middleware/requireAdmin.js';

// ==========================================
// ROUTER CONFIGURATION
// ==========================================

const router = express.Router();

// ==========================================
// ADMIN REGISTRATION
// ==========================================

router.post(
  '/register',
  registerAdministratorProfile
);

// ==========================================
// ADMIN EMAIL OTP AUTHENTICATION
// ==========================================
//
// These routes must remain BEFORE router.use(requireAdmin).
//
// They require:
// 1. Valid Supabase authentication.
// 2. Approved administrator profile.
//
// They do not require OTP verification yet.
//
// OTP-specific Express rate limiters have been removed.
// The database must continue enforcing OTP expiry,
// one-time verification and maximum incorrect attempts.
//

// Request a new OTP.
router.post(
  '/auth/otp/request',
  requireAuthenticatedAdmin,
  requestAdminOtp
);

// Verify the OTP.
router.post(
  '/auth/otp/verify',
  requireAuthenticatedAdmin,
  verifyAdminOtp
);

// Check OTP verification status.
router.get(
  '/auth/otp/status',
  requireAuthenticatedAdmin,
  getAdminOtpStatus
);

// ==========================================
// AUTHENTICATED ADMINISTRATOR ROUTES
// ==========================================
//
// Every route below this point requires:
// 1. Valid Supabase authentication.
// 2. Approved administrator account.
// 3. OTP verification for the current session.
//

router.use(requireAdmin);

// ==========================================
// ADMINISTRATOR PERMISSIONS
// ==========================================

router.get(
  '/permissions/me',
  getMyPermissions
);

// ==========================================
// OWNER-ONLY ROUTES
// ==========================================

router.use(requireOwner);

// Get all administrators.
router.get(
  '/users',
  getAdministrators
);

// Get a specific administrator's permissions.
router.get(
  '/users/:id/permissions',
  getAdministratorPermissions
);

// Update administrator permissions.
router.put(
  '/users/:id/permissions',
  updateAdministratorPermissions
);

// Invite a new administrator.
router.post(
  '/invitations',
  inviteAdministrator
);

// Get administrators awaiting approval.
router.get(
  '/pending',
  getPendingAdministrators
);

// Approve an administrator.
router.patch(
  '/:id/approve',
  approveAdministrator
);

// Reject an administrator.
router.patch(
  '/:id/reject',
  rejectAdministrator
);

// ==========================================
// ROUTE REGISTRATION CONFIRMATION
// ==========================================

console.log('==========================================');
console.log('ADMIN ROUTES REGISTERED');
console.log('==========================================');
console.log('POST /api/admin/register');
console.log('POST /api/admin/auth/otp/request');
console.log('POST /api/admin/auth/otp/verify');
console.log('GET  /api/admin/auth/otp/status');
console.log('GET  /api/admin/permissions/me');
console.log('GET  /api/admin/users');
console.log('GET  /api/admin/users/:id/permissions');
console.log('PUT  /api/admin/users/:id/permissions');
console.log('POST /api/admin/invitations');
console.log('GET  /api/admin/pending');
console.log('PATCH /api/admin/:id/approve');
console.log('PATCH /api/admin/:id/reject');
console.log('==========================================');

export default router;
