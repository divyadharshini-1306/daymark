const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 160,
    },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    category: { type: String, trim: true, default: 'Personal' },
    startDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    endDate: { type: String, default: '' },
    startTime: { type: String, default: '' }, // HH:mm
    endTime: { type: String, default: '' },   // HH:mm
    allDay: { type: Boolean, default: false },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
    reminderMinutesBefore: {
      type: Number,
      min: 0,
      max: 10080,
      default: null,
    },
    reminderJobId: { type: String, default: null },
    reminderSent: { type: Boolean, default: false },
    recurrence: {
      type: String,
      enum: ['none', 'daily', 'weekly', 'monthly'],
      default: 'none',
    },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

eventSchema.index({ userId: 1, startDate: 1 });

module.exports = mongoose.model('Event', eventSchema);
