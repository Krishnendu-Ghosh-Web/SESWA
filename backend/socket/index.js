import jwt from 'jsonwebtoken';
import User from '../models/User.model.js';
import Chat from '../models/Chat.model.js';

// Store online users
const onlineUsers = new Map();

// Socket.IO authentication middleware
const socketAuth = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.cookie?.split('token=')[1]?.split(';')[0];

    if (!token) {
      return next(new Error('Authentication error'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return next(new Error('User not found'));
    }

    socket.user = user;
    next();
  } catch (error) {
    next(new Error('Authentication error'));
  }
};

export const initializeSocketIO = (io) => {
  // Use authentication middleware
  io.use(socketAuth);

  io.on('connection', (socket) => {
    console.log(`✅ User connected: ${socket.user.email} (${socket.id})`);

    // Add user to online users
    onlineUsers.set(socket.user.id.toString(), {
      socketId: socket.id,
      userId: socket.user.id,
      userType: socket.user.userType,
      name: `${socket.user.firstName} ${socket.user.lastName}`
    });

    // Broadcast online users
    io.emit('online-users', Array.from(onlineUsers.values()));

    // Handle user identification for WebRTC
    socket.emit('you-are', { id: socket.id });

    socket.on('whoami', () => {
      socket.emit('you-are', { id: socket.id });
    });

    // Join chat rooms
    socket.on('join-chat', async (chatId) => {
      try {
        const chat = await Chat.findById(chatId);
        
        if (chat && chat.participants.includes(socket.user.id)) {
          socket.join(chatId);
          console.log(`User ${socket.user.email} joined chat ${chatId}`);
        }
      } catch (error) {
        console.error('Error joining chat:', error);
      }
    });

    // Leave chat room
    socket.on('leave-chat', (chatId) => {
      socket.leave(chatId);
      console.log(`User ${socket.user.email} left chat ${chatId}`);
    });

    // Send message
    socket.on('send-message', async (data) => {
      try {
        const { chatId, content, type = 'text' } = data;

        const chat = await Chat.findById(chatId);

        if (!chat || !chat.participants.includes(socket.user.id)) {
          return socket.emit('error', { message: 'Not authorized' });
        }

        const message = {
          sender: socket.user.id,
          content,
          type,
          timestamp: new Date()
        };

        chat.messages.push(message);
        chat.lastMessage = message;
        await chat.save();

        await chat.populate('messages.sender', 'firstName lastName avatar');

        const newMessage = chat.messages[chat.messages.length - 1];

        // Emit to all participants in the chat
        io.to(chatId).emit('new-message', {
          chatId,
          message: newMessage
        });
      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Typing indicator
    socket.on('typing', (data) => {
      const { chatId, isTyping } = data;
      socket.to(chatId).emit('user-typing', {
        chatId,
        userId: socket.user.id,
        userName: `${socket.user.firstName} ${socket.user.lastName}`,
        isTyping
      });
    });

    // WebRTC signaling for video/audio calls
    socket.on('call-user', ({ to, offer }) => {
      console.log(`Call from ${socket.id} to ${to}`);
      io.to(to).emit('incoming-call', {
        from: socket.id,
        offer,
        caller: {
          id: socket.user.id,
          name: `${socket.user.firstName} ${socket.user.lastName}`,
          avatar: socket.user.avatar
        }
      });
    });

    socket.on('answer-call', ({ to, answer }) => {
      console.log(`Call answered by ${socket.id} to ${to}`);
      io.to(to).emit('call-answered', {
        from: socket.id,
        answer
      });
    });

    socket.on('ice-candidate', ({ to, candidate }) => {
      io.to(to).emit('ice-candidate', {
        from: socket.id,
        candidate
      });
    });

    socket.on('end-call', ({ to }) => {
      io.to(to).emit('call-ended', {
        from: socket.id
      });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`❌ User disconnected: ${socket.user.email} (${socket.id})`);
      
      // Remove from online users
      onlineUsers.delete(socket.user.id.toString());
      
      // Broadcast updated online users
      io.emit('online-users', Array.from(onlineUsers.values()));
    });

    // Error handling
    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  });

  // Periodic cleanup of stale connections
  setInterval(() => {
    const connectedSockets = Array.from(io.sockets.sockets.keys());
    for (const [userId, userData] of onlineUsers.entries()) {
      if (!connectedSockets.includes(userData.socketId)) {
        onlineUsers.delete(userId);
      }
    }
  }, 60000); // Every minute

  console.log('✅ Socket.IO initialized');
};

export const getOnlineUsers = () => {
  return Array.from(onlineUsers.values());
};

export const isUserOnline = (userId) => {
  return onlineUsers.has(userId.toString());
};

