import Resource from '../models/Resource.model.js';
import { AppError } from '../middleware/errorHandler.js';

// @desc    Get all resources
// @route   GET /api/resources
// @access  Public
export const getResources = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 12,
      type,
      category,
      subject,
      year,
      branch,
      search,
      featured
    } = req.query;

    // Build query
    const query = { isPublished: true };

    if (type) query.type = type;
    if (category) query.category = category;
    if (subject) query.subject = subject;
    if (year) query.year = parseInt(year);
    if (branch) query.branch = branch;
    if (featured === 'true') query.isFeatured = true;

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // Execute query
    const resources = await Resource.find(query)
      .populate('uploadedBy', 'firstName lastName userType')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const count = await Resource.countDocuments(query);

    res.status(200).json({
      success: true,
      count: resources.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: resources
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single resource
// @route   GET /api/resources/:id
// @access  Public
export const getResource = async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id)
      .populate('uploadedBy', 'firstName lastName userType avatar')
      .populate('comments.user', 'firstName lastName avatar');

    if (!resource) {
      return next(new AppError('Resource not found', 404));
    }

    res.status(200).json({
      success: true,
      data: resource
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create resource
// @route   POST /api/resources
// @access  Private
export const createResource = async (req, res, next) => {
  try {
    req.body.uploadedBy = req.user.id;

    // Auto-approve for admins and representatives
    if (['admin', 'representative'].includes(req.user.userType)) {
      req.body.isPublished = true;
    }

    const resource = await Resource.create(req.body);

    res.status(201).json({
      success: true,
      data: resource
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update resource
// @route   PUT /api/resources/:id
// @access  Private
export const updateResource = async (req, res, next) => {
  try {
    let resource = await Resource.findById(req.params.id);

    if (!resource) {
      return next(new AppError('Resource not found', 404));
    }

    // Check ownership
    if (
      resource.uploadedBy.toString() !== req.user.id &&
      req.user.userType !== 'admin'
    ) {
      return next(new AppError('Not authorized to update this resource', 403));
    }

    resource = await Resource.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      data: resource
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete resource
// @route   DELETE /api/resources/:id
// @access  Private
export const deleteResource = async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id);

    if (!resource) {
      return next(new AppError('Resource not found', 404));
    }

    // Check ownership
    if (
      resource.uploadedBy.toString() !== req.user.id &&
      req.user.userType !== 'admin'
    ) {
      return next(new AppError('Not authorized to delete this resource', 403));
    }

    await resource.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Resource deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Like/Unlike resource
// @route   POST /api/resources/:id/like
// @access  Private
export const likeResource = async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id);

    if (!resource) {
      return next(new AppError('Resource not found', 404));
    }

    const likeIndex = resource.likes.indexOf(req.user.id);

    if (likeIndex > -1) {
      // Unlike
      resource.likes.splice(likeIndex, 1);
    } else {
      // Like
      resource.likes.push(req.user.id);
    }

    await resource.save();

    res.status(200).json({
      success: true,
      data: {
        liked: likeIndex === -1,
        likeCount: resource.likes.length
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add comment
// @route   POST /api/resources/:id/comments
// @access  Private
export const addComment = async (req, res, next) => {
  try {
    const { text } = req.body;

    if (!text) {
      return next(new AppError('Comment text is required', 400));
    }

    const resource = await Resource.findById(req.params.id);

    if (!resource) {
      return next(new AppError('Resource not found', 404));
    }

    resource.comments.push({
      user: req.user.id,
      text
    });

    await resource.save();
    await resource.populate('comments.user', 'firstName lastName avatar');

    const newComment = resource.comments[resource.comments.length - 1];

    res.status(201).json({
      success: true,
      data: newComment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete comment
// @route   DELETE /api/resources/:id/comments/:commentId
// @access  Private
export const deleteComment = async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id);

    if (!resource) {
      return next(new AppError('Resource not found', 404));
    }

    const comment = resource.comments.id(req.params.commentId);

    if (!comment) {
      return next(new AppError('Comment not found', 404));
    }

    // Check ownership
    if (
      comment.user.toString() !== req.user.id &&
      req.user.userType !== 'admin'
    ) {
      return next(new AppError('Not authorized to delete this comment', 403));
    }

    comment.deleteOne();
    await resource.save();

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Increment view count
// @route   POST /api/resources/:id/view
// @access  Private
export const incrementView = async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id);

    if (!resource) {
      return next(new AppError('Resource not found', 404));
    }

    await resource.incrementViews();

    res.status(200).json({
      success: true,
      data: { views: resource.views }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Increment download count
// @route   POST /api/resources/:id/download
// @access  Private
export const incrementDownload = async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id);

    if (!resource) {
      return next(new AppError('Resource not found', 404));
    }

    await resource.incrementDownloads();

    res.status(200).json({
      success: true,
      data: { downloads: resource.downloads }
    });
  } catch (error) {
    next(error);
  }
};

