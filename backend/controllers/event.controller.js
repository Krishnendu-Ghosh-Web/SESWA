import Event from '../models/Event.model.js';
import Notification from '../models/Notification.model.js';
import { AppError } from '../middleware/errorHandler.js';

// @desc    Get all events
// @route   GET /api/events
// @access  Public
export const getEvents = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 12,
      type,
      category,
      search,
      upcoming,
      featured
    } = req.query;

    // Build query
    const query = { isPublished: true };

    if (type) query.type = type;
    if (category) query.category = category;
    if (featured === 'true') query.isFeatured = true;
    
    if (upcoming === 'true') {
      query.startDate = { $gte: new Date() };
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // Execute query
    const events = await Event.find(query)
      .populate('organizer', 'firstName lastName email')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ startDate: -1 });

    const count = await Event.countDocuments(query);

    res.status(200).json({
      success: true,
      count: events.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: events
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single event
// @route   GET /api/events/:id
// @access  Public
export const getEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('organizer', 'firstName lastName email phone')
      .populate('registrations.user', 'firstName lastName email userType');

    if (!event) {
      return next(new AppError('Event not found', 404));
    }

    res.status(200).json({
      success: true,
      data: event
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create event
// @route   POST /api/events
// @access  Private/Admin/Representative
export const createEvent = async (req, res, next) => {
  try {
    req.body.organizer = req.user.id;

    const event = await Event.create(req.body);

    res.status(201).json({
      success: true,
      data: event
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update event
// @route   PUT /api/events/:id
// @access  Private/Admin/Representative
export const updateEvent = async (req, res, next) => {
  try {
    let event = await Event.findById(req.params.id);

    if (!event) {
      return next(new AppError('Event not found', 404));
    }

    // Check ownership
    if (
      event.organizer.toString() !== req.user.id &&
      req.user.userType !== 'admin'
    ) {
      return next(new AppError('Not authorized to update this event', 403));
    }

    event = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      data: event
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete event
// @route   DELETE /api/events/:id
// @access  Private/Admin/Representative
export const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return next(new AppError('Event not found', 404));
    }

    // Check ownership
    if (
      event.organizer.toString() !== req.user.id &&
      req.user.userType !== 'admin'
    ) {
      return next(new AppError('Not authorized to delete this event', 403));
    }

    await event.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Event deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Register for event
// @route   POST /api/events/:id/register
// @access  Private
export const registerForEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return next(new AppError('Event not found', 404));
    }

    // Check if registration is open
    if (!event.isRegistrationOpen) {
      return next(new AppError('Registration is closed for this event', 400));
    }

    // Check if already registered
    const alreadyRegistered = event.registrations.some(
      reg => reg.user.toString() === req.user.id
    );

    if (alreadyRegistered) {
      return next(new AppError('Already registered for this event', 400));
    }

    // Add registration
    event.registrations.push({
      user: req.user.id,
      status: 'confirmed'
    });

    await event.save();

    // Create notification
    await Notification.create({
      recipient: req.user.id,
      type: 'event',
      title: 'Event Registration Confirmed',
      message: `You have successfully registered for ${event.title}`,
      metadata: { eventId: event._id },
      actionUrl: `/events/${event._id}`
    });

    res.status(200).json({
      success: true,
      message: 'Successfully registered for event',
      data: event
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel event registration
// @route   DELETE /api/events/:id/register
// @access  Private
export const cancelRegistration = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return next(new AppError('Event not found', 404));
    }

    // Find registration
    const registrationIndex = event.registrations.findIndex(
      reg => reg.user.toString() === req.user.id
    );

    if (registrationIndex === -1) {
      return next(new AppError('Not registered for this event', 400));
    }

    // Remove registration
    event.registrations.splice(registrationIndex, 1);
    await event.save();

    res.status(200).json({
      success: true,
      message: 'Registration cancelled successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark attendance
// @route   POST /api/events/:id/attendance
// @access  Private/Admin/Representative
export const markAttendance = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const event = await Event.findById(req.params.id);

    if (!event) {
      return next(new AppError('Event not found', 404));
    }

    // Check if user is registered
    const registration = event.registrations.find(
      reg => reg.user.toString() === userId
    );

    if (!registration) {
      return next(new AppError('User not registered for this event', 400));
    }

    // Check if already marked
    const alreadyMarked = event.attendance.some(
      att => att.user.toString() === userId
    );

    if (alreadyMarked) {
      return next(new AppError('Attendance already marked', 400));
    }

    // Mark attendance
    event.attendance.push({
      user: userId,
      markedBy: req.user.id
    });

    registration.attended = true;
    await event.save();

    res.status(200).json({
      success: true,
      message: 'Attendance marked successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get event registrations
// @route   GET /api/events/:id/registrations
// @access  Private/Admin/Representative
export const getEventRegistrations = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('registrations.user', 'firstName lastName email phone userType college');

    if (!event) {
      return next(new AppError('Event not found', 404));
    }

    res.status(200).json({
      success: true,
      count: event.registrations.length,
      data: event.registrations
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's registered events
// @route   GET /api/events/my/events
// @access  Private
export const getMyEvents = async (req, res, next) => {
  try {
    const events = await Event.find({
      'registrations.user': req.user.id,
      isPublished: true
    }).sort({ startDate: -1 });

    res.status(200).json({
      success: true,
      count: events.length,
      data: events
    });
  } catch (error) {
    next(error);
  }
};

