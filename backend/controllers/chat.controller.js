import Chat from '../models/Chat.model.js';
import User from '../models/User.model.js';
import { AppError } from '../middleware/errorHandler.js';

// @desc    Get all chats for user
// @route   GET /api/chat
// @access  Private
export const getChats = async (req, res, next) => {
  try {
    const chats = await Chat.find({
      participants: req.user.id,
      isActive: true
    })
      .populate('participants', 'firstName lastName avatar userType')
      .populate('lastMessage.sender', 'firstName lastName avatar')
      .sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: chats.length,
      data: chats
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single chat
// @route   GET /api/chat/:id
// @access  Private
export const getChat = async (req, res, next) => {
  try {
    const chat = await Chat.findById(req.params.id)
      .populate('participants', 'firstName lastName avatar userType')
      .populate('messages.sender', 'firstName lastName avatar');

    if (!chat) {
      return next(new AppError('Chat not found', 404));
    }

    // Check if user is participant
    if (!chat.participants.some(p => p._id.toString() === req.user.id)) {
      return next(new AppError('Not authorized to access this chat', 403));
    }

    res.status(200).json({
      success: true,
      data: chat
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new chat
// @route   POST /api/chat
// @access  Private
export const createChat = async (req, res, next) => {
  try {
    const { type, name, participants, roomType } = req.body;

    // Validate participants
    if (type === 'direct' && participants.length !== 1) {
      return next(new AppError('Direct chat must have exactly one other participant', 400));
    }

    // Check if direct chat already exists
    if (type === 'direct') {
      const existingChat = await Chat.findOne({
        type: 'direct',
        participants: { $all: [req.user.id, participants[0]] }
      });

      if (existingChat) {
        return res.status(200).json({
          success: true,
          data: existingChat
        });
      }
    }

    // Create chat
    const chatData = {
      type,
      participants: type === 'direct' ? [req.user.id, ...participants] : participants,
      admins: [req.user.id]
    };

    if (name) chatData.name = name;
    if (roomType) chatData.roomType = roomType;

    const chat = await Chat.create(chatData);

    await chat.populate('participants', 'firstName lastName avatar userType');

    res.status(201).json({
      success: true,
      data: chat
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get room messages
// @route   GET /api/chat/room/:room
// @access  Private
export const getRoomMessages = async (req, res, next) => {
  try {
    const { room } = req.params;
    const { limit = 50 } = req.query;

    // Find or create room chat
    let chat = await Chat.findOne({
      type: 'room',
      name: room
    }).populate('messages.sender', 'firstName lastName avatar');

    if (!chat) {
      // Create default room if it doesn't exist
      chat = await Chat.create({
        type: 'room',
        name: room,
        roomType: 'custom',
        participants: [req.user.id],
        admins: [req.user.id]
      });
    }

    // Get last N messages
    const messages = chat.messages.slice(-limit);

    res.status(200).json({
      success: true,
      count: messages.length,
      data: messages
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get direct messages with a user
// @route   GET /api/chat/direct/:userId
// @access  Private
export const getDirectMessages = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { limit = 50 } = req.query;

    // Check if user exists
    const otherUser = await User.findById(userId);
    if (!otherUser) {
      return next(new AppError('User not found', 404));
    }

    // Find or create direct chat
    let chat = await Chat.findOne({
      type: 'direct',
      participants: { $all: [req.user.id, userId] }
    }).populate('messages.sender', 'firstName lastName avatar');

    if (!chat) {
      // Create new direct chat
      chat = await Chat.create({
        type: 'direct',
        participants: [req.user.id, userId],
        admins: [req.user.id, userId]
      });
    }

    // Get last N messages
    const messages = chat.messages.slice(-limit);

    res.status(200).json({
      success: true,
      count: messages.length,
      data: messages
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send message
// @route   POST /api/chat/:id/messages
// @access  Private
export const sendMessage = async (req, res, next) => {
  try {
    const { content, type = 'text', fileUrl, fileName, fileSize } = req.body;

    const chat = await Chat.findById(req.params.id);

    if (!chat) {
      return next(new AppError('Chat not found', 404));
    }

    // Check if user is participant
    if (!chat.participants.includes(req.user.id)) {
      return next(new AppError('Not authorized to send messages in this chat', 403));
    }

    const message = {
      sender: req.user.id,
      content,
      type,
      fileUrl,
      fileName,
      fileSize
    };

    chat.messages.push(message);
    chat.lastMessage = message;
    await chat.save();

    await chat.populate('messages.sender', 'firstName lastName avatar');

    // Get the newly added message
    const newMessage = chat.messages[chat.messages.length - 1];

    // Emit socket event (handled by socket.io)
    const io = req.app.get('io');
    io.to(chat._id.toString()).emit('new-message', {
      chatId: chat._id,
      message: newMessage
    });

    res.status(201).json({
      success: true,
      data: newMessage
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark messages as read
// @route   PUT /api/chat/:id/read
// @access  Private
export const markAsRead = async (req, res, next) => {
  try {
    const chat = await Chat.findById(req.params.id);

    if (!chat) {
      return next(new AppError('Chat not found', 404));
    }

    // Check if user is participant
    if (!chat.participants.includes(req.user.id)) {
      return next(new AppError('Not authorized', 403));
    }

    await chat.markAsRead(req.user.id);

    res.status(200).json({
      success: true,
      message: 'Messages marked as read'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete message
// @route   DELETE /api/chat/messages/:messageId
// @access  Private
export const deleteMessage = async (req, res, next) => {
  try {
    const { messageId } = req.params;

    const chat = await Chat.findOne({
      'messages._id': messageId
    });

    if (!chat) {
      return next(new AppError('Message not found', 404));
    }

    const message = chat.messages.id(messageId);

    // Check if user is sender or admin
    if (
      message.sender.toString() !== req.user.id &&
      !chat.admins.includes(req.user.id)
    ) {
      return next(new AppError('Not authorized to delete this message', 403));
    }

    message.deleteOne();
    await chat.save();

    res.status(200).json({
      success: true,
      message: 'Message deleted'
    });
  } catch (error) {
    next(error);
  }
};

