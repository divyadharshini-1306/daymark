const Event = require('../models/Event');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { cancelReminderJob, scheduleEventReminder } = require('../jobs/queue');
const { invalidateUserDashboard } = require('../services/cache.service');

exports.listEvents = async (req, res, next) => {
  try {
    const filter = { userId: req.user._id };
    if (req.query.category && req.query.category !== 'All') {
      filter.category = req.query.category;
    }
    if (req.query.search && String(req.query.search).trim()) {
      filter.title = { $regex: String(req.query.search).trim(), $options: 'i' };
    }
    if (req.query.start && req.query.end) {
      filter.startDate = { $gte: req.query.start, $lte: req.query.end };
    }

    const events = await Event.find(filter).sort({ startDate: 1, startTime: 1 });
    return sendSuccess(res, { data: events });
  } catch (err) {
    return next(err);
  }
};

exports.createEvent = async (req, res, next) => {
  try {
    const {
      title,
      description = '',
      category = 'Personal',
      startDate,
      endDate = '',
      startTime = '',
      endTime = '',
      allDay = false,
      priority = 'Medium',
      reminderMinutesBefore = null,
      recurrence = 'none',
    } = req.body;

    const eventDoc = await Event.create({
      userId: req.user._id,
      title,
      description,
      category,
      startDate,
      endDate: endDate || startDate,
      startTime,
      endTime,
      allDay: Boolean(allDay),
      priority,
      reminderMinutesBefore:
        reminderMinutesBefore === '' || reminderMinutesBefore === null || reminderMinutesBefore === undefined
          ? null
          : Number(reminderMinutesBefore),
      recurrence,
    });

    const reminder = await scheduleEventReminder(eventDoc);
    if (reminder.jobId) {
      eventDoc.reminderJobId = reminder.jobId;
      await eventDoc.save();
    }

    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Event created.',
      data: eventDoc,
      meta: { reminder },
    });
  } catch (err) {
    return next(err);
  }
};

exports.updateEvent = async (req, res, next) => {
  try {
    const eventDoc = await Event.findOne({ _id: req.params.id, userId: req.user._id });
    if (!eventDoc) return next(new AppError('Event not found.', 404));

    const prevJobId = eventDoc.reminderJobId;
    const fields = [
      'title',
      'description',
      'category',
      'startDate',
      'endDate',
      'startTime',
      'endTime',
      'allDay',
      'priority',
      'recurrence',
      'completed',
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) eventDoc[f] = req.body[f];
    }

    if (req.body.reminderMinutesBefore !== undefined) {
      eventDoc.reminderMinutesBefore =
        req.body.reminderMinutesBefore === null || req.body.reminderMinutesBefore === ''
          ? null
          : Number(req.body.reminderMinutesBefore);
      eventDoc.reminderSent = false;
    }

    // Cancel old job and reschedule if active & has reminder
    if (prevJobId) {
      await cancelReminderJob(prevJobId);
      eventDoc.reminderJobId = null;
    }

    let reminder = { scheduled: false, jobId: null };
    if (!eventDoc.completed && eventDoc.reminderMinutesBefore !== null) {
      reminder = await scheduleEventReminder(eventDoc);
      eventDoc.reminderJobId = reminder.jobId;
    }

    await eventDoc.save();
    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, {
      message: 'Event updated.',
      data: eventDoc,
      meta: { reminder },
    });
  } catch (err) {
    return next(err);
  }
};

exports.deleteEvent = async (req, res, next) => {
  try {
    const eventDoc = await Event.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!eventDoc) return next(new AppError('Event not found.', 404));

    if (eventDoc.reminderJobId) {
      await cancelReminderJob(eventDoc.reminderJobId);
    }

    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { message: 'Event deleted.' });
  } catch (err) {
    return next(err);
  }
};
