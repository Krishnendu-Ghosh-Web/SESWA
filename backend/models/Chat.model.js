import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['text', 'image', 'file', 'video', 'audio'],
    default: 'text'
  },
  fileUrl: {
    type: String
  },
  fileName: {
    type: String
  },
  fileSize: {
    type: Number
  },
  readBy: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],
  deletedFor: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, {
  timestamps: true
});

const chatSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['direct', 'room', 'group'],
    required: true
  },
  name: {
    type: String,
    trim: true,
    required: function() {
      return this.type === 'room' || this.type === 'group';
    }
  },
  description: {
    type: String,
    trim: true
  },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  admins: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  messages: [messageSchema],
  lastMessage: {
    type: messageSchema,
    default: null
  },
  avatar: {
    type: String
  },
  isActive: {
    type: Boolean,
    default: true
  },
  // For room chats (e.g., "General", "Students", "Alumni")
  roomType: {
    type: String,
    enum: ['general', 'students', 'alumni', 'representatives', 'admins', 'custom'],
    required: function() {
      return this.type === 'room';
    }
  },
  // Access control for rooms
  allowedUserTypes: [{
    type: String,
    enum: ['student', 'alumni', 'representative', 'admin']
  }]
}, {
  timestamps: true
});

// Indexes for better performance
chatSchema.index({ participants: 1 });
chatSchema.index({ type: 1 });
chatSchema.index({ roomType: 1 });
chatSchema.index({ 'messages.sender': 1 });
chatSchema.index({ updatedAt: -1 });

// Virtual for unread count per user
chatSchema.methods.getUnreadCount = function(userId) {
  return this.messages.filter(msg => 
    msg.sender.toString() !== userId.toString() &&
    !msg.readBy.some(read => read.user.toString() === userId.toString())
  ).length;
};

// Mark messages as read
chatSchema.methods.markAsRead = function(userId, messageIds = []) {
  const messages = messageIds.length > 0
    ? this.messages.filter(msg => messageIds.includes(msg._id.toString()))
    : this.messages;

  messages.forEach(msg => {
    if (!msg.readBy.some(read => read.user.toString() === userId.toString())) {
      msg.readBy.push({ user: userId, readAt: new Date() });
    }
  });

  return this.save();
};

const Chat = mongoose.model('Chat', chatSchema);

export default Chat;

