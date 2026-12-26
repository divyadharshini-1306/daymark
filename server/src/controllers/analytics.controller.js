const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { getDashboardData } = require('../services/dashboard.service');
const { getAnalyticsData } = require('../services/analytics.service');

exports.getDashboard = async (req, res, next) => {
  try {
    const data = await getDashboardData(req.user._id, req.query.dateKey);
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
};

exports.getAnalytics = async (req, res, next) => {
  try {
    const data = await getAnalyticsData(req.user._id, req.query);
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
};

exports.listNotifications = async (req, res, next) => {
  try {
    const items = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30);
    const unreadCount = items.filter((n) => !n.read).length;
    return sendSuccess(res, { data: { items, unreadCount } });
  } catch (err) {
    return next(err);
  }
};

exports.markNotificationRead = async (req, res, next) => {
  try {
    const doc = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { read: true },
      { new: true }
    );
    if (!doc) return next(new AppError('Notification not found.', 404));
    return sendSuccess(res, { data: doc });
  } catch (err) {
    return next(err);
  }
};

exports.markAllNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user._id, read: false }, { read: true });
    return sendSuccess(res, { message: 'All notifications marked as read.' });
  } catch (err) {
    return next(err);
  }
};

exports.deleteNotification = async (req, res, next) => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    return sendSuccess(res, { message: 'Notification removed.' });
  } catch (err) {
    return next(err);
  }
};
