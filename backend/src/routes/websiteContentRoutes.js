
import express from 'express';
import multer from 'multer';

import {
  getPublicWebsiteContent,
  getAdminWebsiteContent,
  saveWebsiteContent,
  publishWebsiteContent,
  unpublishWebsiteContent,
  uploadWebsiteImage,
} from '../controllers/websiteContentController.js';

import {
  requireAdmin,
  requirePermission,
} from '../middleware/requireAdmin.js';

const router = express.Router();

const allowedImageTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, callback) => {
    if (!allowedImageTypes.includes(file.mimetype)) {
      return callback(
        new Error('Only JPG, PNG, WEBP and GIF images are allowed.')
      );
    }

    callback(null, true);
  },
});

const handleImageUpload = (req, res, next) => {
  imageUpload.single('image')(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          success: false,
          message: 'Image exceeds the 8MB upload limit.',
        });
      }

      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message || 'Invalid image upload.',
    });
  });
};

// Public website content.
router.get('/public', getPublicWebsiteContent);

// Admin content management.
router.get(
  '/admin',
  requireAdmin,
  requirePermission('website.view'),
  getAdminWebsiteContent
);

router.post(
  '/admin/upload',
  requireAdmin,
  requirePermission('website.manage'),
  handleImageUpload,
  uploadWebsiteImage
);

router.put(
  '/admin/:key',
  requireAdmin,
  requirePermission('website.manage'),
  saveWebsiteContent
);

router.post(
  '/admin/:key/publish',
  requireAdmin,
  requirePermission('website.manage'),
  publishWebsiteContent
);

router.post(
  '/admin/:key/unpublish',
  requireAdmin,
  requirePermission('website.manage'),
  unpublishWebsiteContent
);

export default router;
