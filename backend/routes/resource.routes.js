import express from 'express';
import {
  getResources,
  getResource,
  createResource,
  updateResource,
  deleteResource,
  likeResource,
  addComment,
  deleteComment,
  incrementView,
  incrementDownload
} from '../controllers/resource.controller.js';
import { protect, authorize, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// Public/Optional auth routes
router.get('/', optionalAuth, getResources);
router.get('/:id', optionalAuth, getResource);

// Protected routes
router.use(protect);

router.post('/', createResource);
router.put('/:id', updateResource);
router.delete('/:id', deleteResource);

// Interactions
router.post('/:id/like', likeResource);
router.post('/:id/view', incrementView);
router.post('/:id/download', incrementDownload);

// Comments
router.post('/:id/comments', addComment);
router.delete('/:id/comments/:commentId', deleteComment);

export default router;

