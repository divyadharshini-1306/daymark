const mongoose = require('mongoose');

const monthlyReflectionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    year: { type: Number, required: true, min: 2000, max: 2100 },
    month: { type: Number, required: true, min: 1, max: 12 },
    intention: { type: String, trim: true, maxlength: 500, default: '' },
    notes: { type: String, trim: true, maxlength: 5000, default: '' },
    wentWell: { type: String, trim: true, maxlength: 2500, default: '' },
    notAsPlanned: { type: String, trim: true, maxlength: 2500, default: '' },
    accomplished: { type: String, trim: true, maxlength: 2500, default: '' },
    improve: { type: String, trim: true, maxlength: 2500, default: '' },
  },
  { timestamps: true }
);

monthlyReflectionSchema.index({ userId: 1, year: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('MonthlyReflection', monthlyReflectionSchema);
