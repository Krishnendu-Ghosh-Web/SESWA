import express from 'express';
import {
  getEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  registerForEvent,
  cancelRegistration,
  markAttendance,
  getEventRegistrations,
  getMyEvents
} from '../controllers/event.controller.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.get('/', getEvents);
router.get('/:id', getEvent);

// Protected routes
router.use(protect);

// Get user's events
router.get('/my/events', getMyEvents);

// Event registration
router.post('/:id/register', registerForEvent);
router.delete('/:id/register', cancelRegistration);

// Admin/Representative routes
router.post('/', authorize('admin', 'representative'), createEvent);
router.put('/:id', authorize('admin', 'representative'), updateEvent);
router.delete('/:id', authorize('admin', 'representative'), deleteEvent);

// Attendance
router.post('/:id/attendance', authorize('admin', 'representative'), markAttendance);
router.get('/:id/registrations', authorize('admin', 'representative'), getEventRegistrations);

export default router;

