const mongoose = require('mongoose');

const dailyRequirementLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requirementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DailyRequirement',
      required: true,
      index: true,
    },
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    actualValue: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

dailyRequirementLogSchema.index({ userId: 1, requirementId: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.model('DailyRequirementLog', dailyRequirementLogSchema);
