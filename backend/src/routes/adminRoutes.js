
import express from 'express';
import rateLimit from 'express-rate-limit';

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
  requireAuthenticatedAdmin,
} from '../middleware/requireAdmin.js';

import {
  requestAdminOtp,
  verifyAdminOtp,
  getAdminOtpStatus,
} from '../controllers/adminOtpController.js';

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

// Maximum 10 verification requests every 15 minutes.
// The database also enforces a maximum of 5 incorrect attempts.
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

router.post('/register', registerAdministratorProfile);

// ==========================================
// ADMIN EMAIL OTP AUTHENTICATION
// These endpoints must remain accessible before OTP verification.
// They still require a valid Supabase login and approved admin.
// ==========================================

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
// ALL ROUTES BELOW THIS POINT REQUIRE:
// 1. Valid Supabase authentication
// 2. Approved administrator account
// 3. Verified OTP for the current login session
// ==========================================

router.use(requireAdmin);

// ==========================================
// APPROVED ADMINISTRATOR ROUTES
// ==========================================

router.get('/permissions/me', getMyPermissions);

// ==========================================
// OWNER-ONLY ROUTES
// ==========================================

router.use(requireOwner);

router.get('/users', getAdministrators);

router.get(
  '/users/:id/permissions',
  getAdministratorPermissions
);

router.put(
  '/users/:id/permissions',
  updateAdministratorPermissions
);

router.post('/invitations', inviteAdministrator);

router.get('/pending', getPendingAdministrators);

router.patch('/:id/approve', approveAdministrator);

router.patch('/:id/reject', rejectAdministrator);

export default router;
