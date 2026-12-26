const mongoose = require('mongoose');

const habitLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    habitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Habit',
      required: true,
      index: true,
    },
    dateKey: {
      type: String, // YYYY-MM-DD
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    completed: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate habit logs for the same user, habit, and date
habitLogSchema.index({ userId: 1, habitId: 1, dateKey: 1 }, { unique: true });
habitLogSchema.index({ userId: 1, dateKey: 1 });

module.exports = mongoose.model('HabitLog', habitLogSchema);
