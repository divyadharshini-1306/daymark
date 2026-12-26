const mongoose = require('mongoose');

const habitSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    category: {
      type: String,
      trim: true,
      default: 'Personal',
    },
    icon: {
      type: String,
      default: 'check',
    },
    frequency: {
      type: String,
      enum: ['daily', 'weekdays', 'weekends', 'custom'],
      default: 'daily',
    },
    targetPerMonth: {
      type: Number,
      min: 1,
      max: 31,
      default: 30,
    },
    archived: {
      type: Boolean,
      default: false,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

habitSchema.index({ userId: 1, archived: 1, sortOrder: 1 });

module.exports = mongoose.model('Habit', habitSchema);
