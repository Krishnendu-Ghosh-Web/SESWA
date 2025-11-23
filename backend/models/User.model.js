import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  // Common fields for all user types
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  userType: {
    type: String,
    enum: ['student', 'alumni', 'representative', 'admin'],
    required: [true, 'User type is required']
  },
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  avatar: {
    type: String,
    default: null
  },
  isApproved: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },

  // Student-specific fields
  college: {
    type: String,
    required: function() {
      return this.userType === 'student';
    }
  },
  branch: {
    type: String,
    required: function() {
      return this.userType === 'student';
    }
  },
  year: {
    type: Number,
    min: 1,
    max: 5,
    required: function() {
      return this.userType === 'student';
    }
  },
  rollNumber: {
    type: String,
    trim: true
  },
  district: {
    type: String,
    trim: true
  },

  // Alumni-specific fields
  graduationYear: {
    type: Number,
    required: function() {
      return this.userType === 'alumni';
    }
  },
  currentPosition: {
    type: String,
    trim: true
  },
  company: {
    type: String,
    trim: true
  },

  // Representative-specific fields
  department: {
    type: String,
    required: function() {
      return this.userType === 'representative';
    }
  },
  employeeId: {
    type: String,
    trim: true
  },

  // Admin-specific fields
  gbMemberCode: {
    type: String,
    unique: true,
    sparse: true,
    required: function() {
      return this.userType === 'admin';
    }
  },
  position: {
    type: String,
    required: function() {
      return this.userType === 'admin';
    }
  },
  permissions: {
    type: [String],
    default: [],
    enum: ['all', 'users', 'events', 'resources', 'analytics', 'content']
  },

  // Metadata
  lastLogin: {
    type: Date
  },
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  verificationToken: String,
  verificationExpire: Date

}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Index for faster queries
userSchema.index({ email: 1 });
userSchema.index({ userType: 1 });
userSchema.index({ college: 1 });
userSchema.index({ isApproved: 1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Get public profile (without sensitive data)
userSchema.methods.getPublicProfile = function() {
  const user = this.toObject();
  delete user.password;
  delete user.resetPasswordToken;
  delete user.resetPasswordExpire;
  delete user.verificationToken;
  delete user.verificationExpire;
  return user;
};

const User = mongoose.model('User', userSchema);

export default User;

