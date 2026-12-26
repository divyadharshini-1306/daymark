const mongoose = require('mongoose');

const reflectionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    dateKey: {
      type: String, // YYYY-MM-DD
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    moodScore: {
      type: Number,
      min: 1,
      max: 10,
      default: 7,
    },
    moodCategory: {
      type: String,
      enum: ['Happy', 'Motivated', 'Calm', 'Neutral', 'Tired', 'Stressed', 'Overwhelmed'],
      default: 'Calm',
    },
    wentWell: { type: String, trim: true, maxlength: 3000, default: '' },
    proudOf: { type: String, trim: true, maxlength: 2000, default: '' },
    gratefulFor: { type: [String], default: [] },
    difficult: { type: String, trim: true, maxlength: 2000, default: '' },
    lesson: { type: String, trim: true, maxlength: 2000, default: '' },
    winOfToday: { type: String, trim: true, maxlength: 1000, default: '' },
    tomorrowFocus: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

// Strictly one reflection per user per date
reflectionSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.model('Reflection', reflectionSchema);
