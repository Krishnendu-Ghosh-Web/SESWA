import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Resource title is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Resource description is required']
  },
  type: {
    type: String,
    enum: ['document', 'video', 'link', 'book', 'article', 'tutorial', 'other'],
    required: true
  },
  category: {
    type: String,
    enum: ['academic', 'scholarship', 'career', 'counselling', 'cultural', 'other'],
    required: true
  },
  subject: {
    type: String,
    trim: true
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
  fileType: {
    type: String
  },
  externalUrl: {
    type: String,
    trim: true
  },
  thumbnail: {
    type: String
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  year: {
    type: Number,
    min: 1,
    max: 5
  },
  branch: {
    type: String,
    trim: true
  },
  college: {
    type: String,
    trim: true
  },
  semester: {
    type: Number,
    min: 1,
    max: 10
  },
  downloads: {
    type: Number,
    default: 0
  },
  views: {
    type: Number,
    default: 0
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  comments: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    text: {
      type: String,
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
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
  metadata: {
    author: String,
    publisher: String,
    publishedDate: Date,
    edition: String,
    isbn: String,
    language: String,
    pages: Number
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
resourceSchema.index({ type: 1 });
resourceSchema.index({ category: 1 });
resourceSchema.index({ tags: 1 });
resourceSchema.index({ uploadedBy: 1 });
resourceSchema.index({ isPublished: 1 });
resourceSchema.index({ createdAt: -1 });

// Virtual for like count
resourceSchema.virtual('likeCount').get(function() {
  return this.likes?.length || 0;
});

// Virtual for comment count
resourceSchema.virtual('commentCount').get(function() {
  return this.comments?.length || 0;
});

// Increment view count
resourceSchema.methods.incrementViews = function() {
  this.views += 1;
  return this.save();
};

// Increment download count
resourceSchema.methods.incrementDownloads = function() {
  this.downloads += 1;
  return this.save();
};

const Resource = mongoose.model('Resource', resourceSchema);

export default Resource;

