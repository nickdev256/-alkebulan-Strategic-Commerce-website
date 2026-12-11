
import express from 'express';
import multer from 'multer';

import {
  getTeamMembers,
  getTeamMemberById,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
  uploadTeamImage,
} from '../controllers/teamController.js';

import {
  requireAdmin,
  requirePermission,
} from '../middleware/requireAdmin.js';

const router = express.Router();

// ==========================================
// IMAGE UPLOAD CONFIGURATION
// ==========================================

const storage = multer.memoryStorage();

const allowedMimeTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

const imageUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return callback(
        new Error('Only JPEG, PNG and WebP images are allowed.')
      );
    }

    callback(null, true);
  },
});

// Handle Multer errors.
const handleImageUpload = (req, res, next) => {
  imageUpload.single('image')(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          success: false,
          message: 'Image must not exceed 5 MB.',
        });
      }

      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    next();
  });
};

// ==========================================
// OPTIONAL CMS AUTHENTICATION FOR READ ROUTES
// ==========================================

// No token: public visitor.
// Bearer token: authenticate and check team.view.
// This allows the CMS to see drafts while the public
// website only receives published profiles.

const optionalTeamView = (req, res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return next();
  }

  if (!authorization.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Invalid authorization header.',
    });
  }

  return requireAdmin(req, res, (error) => {
    if (error) return next(error);

    return requirePermission('team.view')(req, res, next);
  });
};

// ==========================================
// TEAM READ ROUTES
// ==========================================

// Public: published profiles only.
// CMS with team.view: all profiles, including drafts.
router.get('/', optionalTeamView, getTeamMembers);

// Public: published profile only.
// CMS with team.view: any profile, including drafts.
router.get('/:id', optionalTeamView, getTeamMemberById);

// ==========================================
// PROTECTED TEAM MANAGEMENT ROUTES
// ==========================================

router.use(requireAdmin);

// Upload profile photographs and organization logos.
router.post(
  '/upload',
  requirePermission('team.manage'),
  handleImageUpload,
  uploadTeamImage
);

// Create team member.
router.post(
  '/',
  requirePermission('team.manage'),
  createTeamMember
);

// Update team member.
router.put(
  '/:id',
  requirePermission('team.manage'),
  updateTeamMember
);

// Delete team member.
router.delete(
  '/:id',
  requirePermission('team.delete'),
  deleteTeamMember
);

export default router;
