import express from 'express';
import {
  uploadFile,
  uploadMultipleFiles,
  deleteFile
} from '../controllers/upload.controller.js';
import { protect } from '../middleware/auth.js';
import { uploadSingle, uploadMultiple } from '../middleware/upload.js';
import { uploadLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// All routes are protected
router.use(protect);
router.use(uploadLimiter);

// Single file upload
router.post('/single', uploadSingle('file'), uploadFile);

// Multiple files upload
router.post('/multiple', uploadMultiple('files', 5), uploadMultipleFiles);

// Delete file
router.delete('/:publicId', deleteFile);

export default router;

