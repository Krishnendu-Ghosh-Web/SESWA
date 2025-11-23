import express from 'express';
import {
  getUsers,
  getUser,
  updateProfile,
  deleteUser,
  getUsersByType,
  searchUsers
} from '../controllers/user.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// All routes are protected
router.use(protect);

// Search users
router.get('/search', searchUsers);

// Get users by type
router.get('/type/:userType', getUsersByType);

// Get all users (admin only)
router.get('/', authorize('admin'), getUsers);

// Get single user
router.get('/:id', getUser);

// Update own profile
router.put('/profile', updateProfile);

// Delete user (admin only)
router.delete('/:id', authorize('admin'), deleteUser);

export default router;

