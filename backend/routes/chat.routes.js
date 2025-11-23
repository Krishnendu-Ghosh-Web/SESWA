import express from 'express';
import {
  getChats,
  getChat,
  createChat,
  getRoomMessages,
  getDirectMessages,
  sendMessage,
  markAsRead,
  deleteMessage
} from '../controllers/chat.controller.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// All routes are protected
router.use(protect);

// Get all chats for user
router.get('/', getChats);

// Get room messages
router.get('/room/:room', getRoomMessages);

// Get direct messages with a user
router.get('/direct/:userId', getDirectMessages);

// Create new chat
router.post('/', createChat);

// Get single chat
router.get('/:id', getChat);

// Send message
router.post('/:id/messages', sendMessage);

// Mark messages as read
router.put('/:id/read', markAsRead);

// Delete message
router.delete('/messages/:messageId', deleteMessage);

export default router;

