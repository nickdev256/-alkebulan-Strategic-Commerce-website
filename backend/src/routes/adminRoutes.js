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

// Strategic Partners CMS
import {
  getPartnerOrganizations,
  createPartner,
  updatePartner,
  deletePartner,
} from '../controllers/partnerController.js';

// ==========================================
// MIDDLEWARE IMPORTS
// ==========================================

import {
  requireAdmin,
  requireOwner,
  requireAuthenticatedAdmin,
  requirePermission,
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

// Both Super Admin and Admin must:
// 1. Authenticate through Supabase.
// 2. Have an approved administrator profile.
// 3. Complete email OTP verification.

// OTP routes must remain BEFORE requireAdmin.

router.post(
  '/auth/otp/request',
  requireAuthenticatedAdmin,
  requestAdminOtp
);

router.post(
  '/auth/otp/verify',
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

// Both roles can access routes below this point
// after completing OTP verification.

router.use(requireAdmin);

// ==========================================
// DASHBOARD PERMISSIONS
// ==========================================

router.get(
  '/permissions/me',
  getMyPermissions
);

// ==========================================
// STRATEGIC PARTNERS CMS
// ==========================================

// partners.view:
// - View partner records.
//
// partners.manage:
// - Create partner records.
// - Edit partner profiles.
// - Publish and unpublish partners.
// - Delete partner records.
//
// Super Admin access is automatically granted
// by the existing requirePermission middleware.

router.get(
  '/partners',
  requirePermission('partners.view'),
  getPartnerOrganizations
);

router.post(
  '/partners',
  requirePermission('partners.manage'),
  createPartner
);

router.put(
  '/partners/:id',
  requirePermission('partners.manage'),
  updatePartner
);

router.delete(
  '/partners/:id',
  requirePermission('partners.manage'),
  deletePartner
);

// ==========================================
// SUPER ADMIN ONLY
// ==========================================

// Only Super Admin can access routes below.
// Regular administrators are denied access.

router.use(requireOwner);

// View all administrators.
router.get(
  '/users',
  getAdministrators
);

// View a specific administrator's permissions.
router.get(
  '/users/:id/permissions',
  getAdministratorPermissions
);

// Assign or update administrator permissions.
router.put(
  '/users/:id/permissions',
  updateAdministratorPermissions
);

// Invite a new administrator.
router.post(
  '/invitations',
  inviteAdministrator
);

// View administrators awaiting approval.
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

console.log('AUTHENTICATION ROUTES');
console.log('POST /api/admin/auth/otp/request');
console.log('POST /api/admin/auth/otp/verify');
console.log('GET  /api/admin/auth/otp/status');

console.log('ADMIN AND SUPER ADMIN ROUTES');
console.log('GET  /api/admin/permissions/me');

console.log('STRATEGIC PARTNERS CMS ROUTES');
console.log('GET    /api/admin/partners');
console.log('POST   /api/admin/partners');
console.log('PUT    /api/admin/partners/:id');
console.log('DELETE /api/admin/partners/:id');

console.log('SUPER ADMIN ONLY ROUTES');
console.log('GET   /api/admin/users');
console.log('GET   /api/admin/users/:id/permissions');
console.log('PUT   /api/admin/users/:id/permissions');
console.log('POST  /api/admin/invitations');
console.log('GET   /api/admin/pending');
console.log('PATCH /api/admin/:id/approve');
console.log('PATCH /api/admin/:id/reject');

console.log('==========================================');

export default router;