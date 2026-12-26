const mongoose = require('mongoose');

const dailyRequirementSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    unit: { type: String, trim: true, maxlength: 30, default: 'units' },
    targetValue: { type: Number, required: true, min: 0.1 },
    icon: { type: String, default: 'activity' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('DailyRequirement', dailyRequirementSchema);
