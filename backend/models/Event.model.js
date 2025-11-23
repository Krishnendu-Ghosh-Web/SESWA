import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Event title is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Event description is required']
  },
  type: {
    type: String,
    enum: ['picnic', 'freshers', 'cultural', 'workshop', 'seminar', 'meeting', 'other'],
    required: true
  },
  category: {
    type: String,
    enum: ['upcoming', 'ongoing', 'past'],
    default: 'upcoming'
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },
  location: {
    venue: {
      type: String,
      required: true
    },
    address: String,
    city: String,
    state: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  images: [{
    url: String,
    caption: String
  }],
  banner: {
    type: String
  },
  capacity: {
    type: Number,
    min: 0
  },
  registrationDeadline: {
    type: Date
  },
  registrationFee: {
    type: Number,
    default: 0,
    min: 0
  },
  registrations: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    registeredAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled'],
      default: 'pending'
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded'],
      default: 'pending'
    },
    attended: {
      type: Boolean,
      default: false
    }
  }],
  attendance: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    markedAt: {
      type: Date,
      default: Date.now
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  tags: [{
    type: String,
    trim: true
  }],
  isPublished: {
    type: Boolean,
    default: false
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  allowedUserTypes: [{
    type: String,
    enum: ['student', 'alumni', 'representative', 'admin', 'all']
  }],
  contactInfo: {
    name: String,
    email: String,
    phone: String
  },
  agenda: [{
    time: String,
    activity: String,
    speaker: String
  }],
  resources: [{
    title: String,
    url: String,
    type: String
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
eventSchema.index({ startDate: 1 });
eventSchema.index({ type: 1 });
eventSchema.index({ category: 1 });
eventSchema.index({ isPublished: 1 });
eventSchema.index({ tags: 1 });

// Virtual for registration count
eventSchema.virtual('registrationCount').get(function() {
  return this.registrations?.length || 0;
});

// Virtual for attendance count
eventSchema.virtual('attendanceCount').get(function() {
  return this.attendance?.length || 0;
});

// Virtual for available slots
eventSchema.virtual('availableSlots').get(function() {
  if (!this.capacity) return null;
  return this.capacity - (this.registrations?.length || 0);
});

// Check if registration is open
eventSchema.virtual('isRegistrationOpen').get(function() {
  const now = new Date();
  const deadlinePassed = this.registrationDeadline && now > this.registrationDeadline;
  const capacityFull = this.capacity && this.registrations?.length >= this.capacity;
  return !deadlinePassed && !capacityFull && this.isPublished;
});

// Update category based on dates
eventSchema.pre('save', function(next) {
  const now = new Date();
  if (this.endDate < now) {
    this.category = 'past';
  } else if (this.startDate <= now && this.endDate >= now) {
    this.category = 'ongoing';
  } else {
    this.category = 'upcoming';
  }
  next();
});

const Event = mongoose.model('Event', eventSchema);

export default Event;

