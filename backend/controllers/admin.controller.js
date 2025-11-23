import User from '../models/User.model.js';
import Event from '../models/Event.model.js';
import Resource from '../models/Resource.model.js';
import Chat from '../models/Chat.model.js';
import Notification from '../models/Notification.model.js';
import { AppError } from '../middleware/errorHandler.js';
import { sendEmail, emailTemplates } from '../utils/email.js';

// @desc    Get dashboard statistics
// @route   GET /api/admin/dashboard/stats
// @access  Private/Admin
export const getDashboardStats = async (req, res, next) => {
  try {
    // Get counts
    const totalUsers = await User.countDocuments();
    const totalStudents = await User.countDocuments({ userType: 'student' });
    const totalAlumni = await User.countDocuments({ userType: 'alumni' });
    const totalRepresentatives = await User.countDocuments({ userType: 'representative' });
    const pendingApprovals = await User.countDocuments({ isApproved: false });
    
    const totalEvents = await Event.countDocuments();
    const upcomingEvents = await Event.countDocuments({
      startDate: { $gte: new Date() },
      isPublished: true
    });
    
    const totalResources = await Resource.countDocuments();
    const pendingResources = await Resource.countDocuments({ isPublished: false });

    // Recent registrations (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentRegistrations = await User.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    // Active users (logged in last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const activeUsers = await User.countDocuments({
      lastLogin: { $gte: sevenDaysAgo }
    });

    res.status(200).json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          students: totalStudents,
          alumni: totalAlumni,
          representatives: totalRepresentatives,
          pendingApprovals,
          recentRegistrations,
          activeUsers
        },
        events: {
          total: totalEvents,
          upcoming: upcomingEvents
        },
        resources: {
          total: totalResources,
          pending: pendingResources
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get pending user approvals
// @route   GET /api/admin/approvals
// @access  Private/Admin
export const getPendingApprovals = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, userType } = req.query;

    const query = { isApproved: false };
    if (userType) query.userType = userType;

    const users = await User.find(query)
      .select('-password')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const count = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      count: users.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve user
// @route   PUT /api/admin/users/:id/approve
// @access  Private/Admin
export const approveUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return next(new AppError('User not found', 404));
    }

    if (user.isApproved) {
      return next(new AppError('User already approved', 400));
    }

    user.isApproved = true;
    await user.save();

    // Send approval email
    try {
      const template = emailTemplates.accountApproved(user.firstName);
      await sendEmail({
        to: user.email,
        subject: template.subject,
        html: template.html
      });
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
    }

    // Create notification
    await Notification.create({
      recipient: user._id,
      type: 'approval',
      title: 'Account Approved',
      message: 'Your account has been approved. You can now access all features.',
      priority: 'high'
    });

    res.status(200).json({
      success: true,
      message: 'User approved successfully',
      data: user.getPublicProfile()
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject user
// @route   PUT /api/admin/users/:id/reject
// @access  Private/Admin
export const rejectUser = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return next(new AppError('User not found', 404));
    }

    // Send rejection email
    try {
      await sendEmail({
        to: user.email,
        subject: 'Account Registration - Update',
        text: `Your account registration has been reviewed. ${reason || 'Please contact support for more information.'}`
      });
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
    }

    // Delete user
    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: 'User rejected and removed'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle user active status
// @route   PUT /api/admin/users/:id/toggle-status
// @access  Private/Admin
export const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return next(new AppError('User not found', 404));
    }

    user.isActive = !user.isActive;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      data: { isActive: user.isActive }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get analytics
// @route   GET /api/admin/analytics
// @access  Private/Admin
export const getAnalytics = async (req, res, next) => {
  try {
    const { period = '30' } = req.query;
    const days = parseInt(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // User registrations over time
    const userRegistrations = await User.aggregate([
      {
        $match: { createdAt: { $gte: startDate } }
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            userType: '$userType'
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.date': 1 }
      }
    ]);

    // Event registrations
    const eventStats = await Event.aggregate([
      {
        $match: { createdAt: { $gte: startDate } }
      },
      {
        $project: {
          title: 1,
          type: 1,
          registrationCount: { $size: '$registrations' },
          attendanceCount: { $size: '$attendance' }
        }
      }
    ]);

    // Resource statistics
    const resourceStats = await Resource.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalViews: { $sum: '$views' },
          totalDownloads: { $sum: '$downloads' }
        }
      }
    ]);

    // College-wise distribution
    const collegeDistribution = await User.aggregate([
      {
        $match: { college: { $exists: true, $ne: null } }
      },
      {
        $group: {
          _id: '$college',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        userRegistrations,
        eventStats,
        resourceStats,
        collegeDistribution
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Moderate content
// @route   PUT /api/admin/moderate/:type/:id
// @access  Private/Admin
export const moderateContent = async (req, res, next) => {
  try {
    const { type, id } = req.params;
    const { action, reason } = req.body; // action: 'approve', 'reject', 'feature'

    let Model;
    switch (type) {
      case 'event':
        Model = Event;
        break;
      case 'resource':
        Model = Resource;
        break;
      default:
        return next(new AppError('Invalid content type', 400));
    }

    const content = await Model.findById(id);

    if (!content) {
      return next(new AppError(`${type} not found`, 404));
    }

    switch (action) {
      case 'approve':
        content.isPublished = true;
        break;
      case 'reject':
        content.isPublished = false;
        break;
      case 'feature':
        content.isFeatured = !content.isFeatured;
        break;
      default:
        return next(new AppError('Invalid action', 400));
    }

    await content.save();

    res.status(200).json({
      success: true,
      message: `${type} ${action}ed successfully`,
      data: content
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Send bulk notification
// @route   POST /api/admin/notifications/bulk
// @access  Private/Admin
export const bulkNotification = async (req, res, next) => {
  try {
    const {
      userTypes,
      title,
      message,
      priority = 'normal',
      actionUrl
    } = req.body;

    if (!userTypes || !Array.isArray(userTypes) || userTypes.length === 0) {
      return next(new AppError('User types array is required', 400));
    }

    // Get all users of specified types
    const users = await User.find({
      userType: { $in: userTypes },
      isApproved: true,
      isActive: true
    }).select('_id');

    const userIds = users.map(u => u._id);

    // Create notifications
    const notifications = await Promise.all(
      userIds.map(userId =>
        Notification.create({
          recipient: userId,
          sender: req.user.id,
          type: 'announcement',
          title,
          message,
          priority,
          actionUrl
        })
      )
    );

    // Emit socket events
    const io = req.app.get('io');
    userIds.forEach(userId => {
      io.to(userId.toString()).emit('new-notification', {
        type: 'announcement',
        title,
        message,
        priority
      });
    });

    res.status(201).json({
      success: true,
      message: `Notification sent to ${notifications.length} users`,
      count: notifications.length
    });
  } catch (error) {
    next(error);
  }
};

