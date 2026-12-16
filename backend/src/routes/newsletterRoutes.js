
import express from 'express';
import rateLimit from 'express-rate-limit';

import {
  subscribeToNewsletter,
  showUnsubscribePage,
  unsubscribeFromNewsletter,
  getNewsletterSubscribers,
  unsubscribeSubscriber,
  getNewsletterCampaigns,
  getNewsletterCampaign,
  createNewsletterCampaign,
  updateNewsletterCampaign,
  publishNewsletterCampaign,
  resumeNewsletterCampaign,
  sendNewsletterCampaign,
  sendTestNewsletterCampaign,
  deleteNewsletterCampaign,
  previewNewsletterCampaign,
  uploadNewsletterImage,
} from '../controllers/newsletterController.js';

import {
  requireAdmin,
  requirePermission,
} from '../middleware/requireAdmin.js';

const router = express.Router();

// ==========================================
// PUBLIC RATE LIMITS
// ==========================================

const subscribeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many subscription attempts. Please try again later.',
  },
});

const unsubscribeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

// ==========================================
// PUBLIC NEWSLETTER ROUTES
// ==========================================

// Subscribe.
router.post('/subscribe', subscribeLimiter, subscribeToNewsletter);
router.post('/', subscribeLimiter, subscribeToNewsletter);

// Public unsubscribe.
router.get('/unsubscribe', unsubscribeLimiter, showUnsubscribePage);
router.post('/unsubscribe', unsubscribeLimiter, unsubscribeFromNewsletter);

// ==========================================
// PROTECTED NEWSLETTER ADMIN ROUTES
// ==========================================

// All CMS newsletter routes require approved CMS access.
router.use('/admin', requireAdmin);

// ==========================================
// SUBSCRIBERS
// ==========================================

router.get(
  '/admin/subscribers',
  requirePermission('newsletter.view'),
  getNewsletterSubscribers
);

router.post(
  '/admin/subscribers/:id/unsubscribe',
  requirePermission('newsletter.manage'),
  unsubscribeSubscriber
);

router.patch(
  '/admin/subscribers/:id/unsubscribe',
  requirePermission('newsletter.manage'),
  unsubscribeSubscriber
);

// ==========================================
// CAMPAIGNS - VIEW
// ==========================================

router.get(
  '/admin/campaigns',
  requirePermission('newsletter.view'),
  getNewsletterCampaigns
);

router.get(
  '/admin/campaigns/:id',
  requirePermission('newsletter.view'),
  getNewsletterCampaign
);

// ==========================================
// CAMPAIGNS - CREATE AND EDIT
// ==========================================

router.post(
  '/admin/campaigns',
  requirePermission('newsletter.manage'),
  createNewsletterCampaign
);

// Keep preview route before campaign ID routes.
router.post(
  '/admin/campaigns/preview',
  requirePermission('newsletter.manage'),
  previewNewsletterCampaign
);

// Upload campaign images.
router.post(
  '/admin/uploads/images',
  requirePermission('newsletter.manage'),
  uploadNewsletterImage
);

router.patch(
  '/admin/campaigns/:id',
  requirePermission('newsletter.manage'),
  updateNewsletterCampaign
);

router.put(
  '/admin/campaigns/:id',
  requirePermission('newsletter.manage'),
  updateNewsletterCampaign
);

router.delete(
  '/admin/campaigns/:id',
  requirePermission('newsletter.manage'),
  deleteNewsletterCampaign
);

// ==========================================
// CAMPAIGNS - PUBLISH AND SEND
// ==========================================

router.post(
  '/admin/campaigns/:id/publish',
  requirePermission('newsletter.publish'),
  publishNewsletterCampaign
);

router.post(
  '/admin/campaigns/:id/send',
  requirePermission('newsletter.publish'),
  sendNewsletterCampaign
);

router.post(
  '/admin/campaigns/:id/resume',
  requirePermission('newsletter.publish'),
  resumeNewsletterCampaign
);

router.post(
  '/admin/campaigns/:id/test',
  requirePermission('newsletter.publish'),
  sendTestNewsletterCampaign
);

export default router;
