
import express from 'express';
import rateLimit from 'express-rate-limit';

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
// OTP RATE LIMITING
// ==========================================

// Maximum 3 OTP requests every 15 minutes.
const otpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many OTP requests. Please wait 15 minutes.',
  },
});

// Maximum 10 OTP verification requests every 15 minutes.
// The database separately enforces a maximum of 5 incorrect attempts.
const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many verification requests. Please try again later.',
  },
});

// ==========================================
// ADMIN REGISTRATION
// ==========================================

// Register an administrator profile.
// The controller must enforce the appropriate invitation/approval rules.
router.post(
  '/register',
  registerAdministratorProfile
);

// ==========================================
// ADMIN EMAIL OTP AUTHENTICATION
// ==========================================
//
// These endpoints must remain BEFORE requireAdmin.
//
// They require a valid Supabase login and an approved
// administrator account, but do not require OTP yet.
//
// Flow:
// 1. Request a login OTP.
// 2. Verify the six-digit OTP.
// 3. Check OTP verification status for this session.
//

router.post(
  '/auth/otp/request',
  otpRequestLimiter,
  requireAuthenticatedAdmin,
  requestAdminOtp
);

router.post(
  '/auth/otp/verify',
  otpVerifyLimiter,
  requireAuthenticatedAdmin,
  verifyAdminOtp
);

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
// 2. An approved administrator account.
// 3. OTP verification for the current login session.
//

router.use(requireAdmin);

// ==========================================
// ADMINISTRATOR PERMISSIONS
// ==========================================

// Get the current administrator's permissions.
router.get(
  '/permissions/me',
  getMyPermissions
);

// ==========================================
// OWNER-ONLY ROUTES
// ==========================================
//
// Every route below this point additionally requires
// the administrator to have the owner role.
//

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

// Update a specific administrator's permissions.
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
