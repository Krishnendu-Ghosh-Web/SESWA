import express from 'express';
import {
  getDashboardStats,
  getPendingApprovals,
  approveUser,
  rejectUser,
  toggleUserStatus,
  getAnalytics,
  moderateContent,
  bulkNotification
} from '../controllers/admin.controller.js';
import { protect, authorize, checkPermission } from '../middleware/auth.js';

const router = express.Router();

// All routes require admin authentication
router.use(protect);
router.use(authorize('admin'));

// Dashboard
router.get('/dashboard/stats', getDashboardStats);
router.get('/analytics', checkPermission('analytics', 'all'), getAnalytics);

// User management
router.get('/approvals', checkPermission('users', 'all'), getPendingApprovals);
router.put('/users/:id/approve', checkPermission('users', 'all'), approveUser);
router.put('/users/:id/reject', checkPermission('users', 'all'), rejectUser);
router.put('/users/:id/toggle-status', checkPermission('users', 'all'), toggleUserStatus);

// Content moderation
router.put('/moderate/:type/:id', checkPermission('content', 'all'), moderateContent);

// Bulk operations
router.post('/notifications/bulk', checkPermission('all'), bulkNotification);

export default router;

