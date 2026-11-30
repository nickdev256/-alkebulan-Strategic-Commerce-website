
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

const router = express.Router();

// Store images temporarily in memory before uploading to Supabase.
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

// Handle Multer errors without changing the global error handler.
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

// Upload team photographs and organization logos.
// Register this before the /:id routes.
router.post('/upload', handleImageUpload, uploadTeamImage);

// Existing team management routes.
router.get('/', getTeamMembers);
router.get('/:id', getTeamMemberById);
router.post('/', createTeamMember);
router.put('/:id', updateTeamMember);
router.delete('/:id', deleteTeamMember);

export default router;
