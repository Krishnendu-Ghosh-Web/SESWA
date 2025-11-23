import Notification from '../models/Notification.model.js';
import { AppError } from '../middleware/errorHandler.js';

// @desc    Get user's notifications
// @route   GET /api/notifications
// @access  Private
export const getNotifications = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      type,
      read,
      priority
    } = req.query;

    // Build query
    const query = { recipient: req.user.id };

    if (type) query.type = type;
    if (read !== undefined) query.read = read === 'true';
    if (priority) query.priority = priority;

    // Execute query
    const notifications = await Notification.find(query)
      .populate('sender', 'firstName lastName avatar')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const count = await Notification.countDocuments(query);

    res.status(200).json({
      success: true,
      count: notifications.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: notifications
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get unread notification count
// @route   GET /api/notifications/unread/count
// @access  Private
export const getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.getUnreadCount(req.user.id);

    res.status(200).json({
      success: true,
      data: { count }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
export const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return next(new AppError('Notification not found', 404));
    }

    // Check ownership
    if (notification.recipient.toString() !== req.user.id) {
      return next(new AppError('Not authorized', 403));
    }

    await notification.markAsRead();

    res.status(200).json({
      success: true,
      data: notification
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
export const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.markAllAsRead(req.user.id);

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete notification
// @route   DELETE /api/notifications/:id
// @access  Private
export const deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return next(new AppError('Notification not found', 404));
    }

    // Check ownership
    if (notification.recipient.toString() !== req.user.id) {
      return next(new AppError('Not authorized', 403));
    }

    await notification.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Notification deleted'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create notification (admin only)
// @route   POST /api/notifications
// @access  Private/Admin
export const createNotification = async (req, res, next) => {
  try {
    const {
      recipients,
      type,
      title,
      message,
      priority,
      actionUrl,
      metadata
    } = req.body;

    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return next(new AppError('Recipients array is required', 400));
    }

    // Create notifications for all recipients
    const notifications = await Promise.all(
      recipients.map(recipientId =>
        Notification.create({
          recipient: recipientId,
          sender: req.user.id,
          type,
          title,
          message,
          priority,
          actionUrl,
          metadata
        })
      )
    );

    // Emit socket event for real-time notifications
    const io = req.app.get('io');
    recipients.forEach(recipientId => {
      io.to(recipientId.toString()).emit('new-notification', {
        type,
        title,
        message,
        priority
      });
    });

    res.status(201).json({
      success: true,
      count: notifications.length,
      data: notifications
    });
  } catch (error) {
    next(error);
  }
};

