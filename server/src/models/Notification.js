const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['event_reminder', 'goal_deadline', 'habit_reminder', 'daily_reminder', 'system'],
      default: 'system',
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, trim: true, maxlength: 500, default: '' },
    read: { type: Boolean, default: false, index: true },
    scheduledFor: { type: Date, default: null },
    relatedEventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      default: null,
    },
    deliveryChannel: {
      type: String,
      enum: ['in_app'],
      default: 'in_app',
    },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
