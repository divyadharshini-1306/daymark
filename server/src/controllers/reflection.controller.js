const Reflection = require('../models/Reflection');
const MonthlyReflection = require('../models/MonthlyReflection');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { isValidDateKey, toDateKey } = require('../utils/dateUtils');
const { invalidateUserDashboard } = require('../services/cache.service');

exports.listReflections = async (req, res, next) => {
  try {
    const filter = { userId: req.user._id };
    if (req.query.search && String(req.query.search).trim()) {
      const rx = { $regex: String(req.query.search).trim(), $options: 'i' };
      filter.$or = [
        { wentWell: rx },
        { proudOf: rx },
        { difficult: rx },
        { lesson: rx },
        { winOfToday: rx },
        { tomorrowFocus: rx },
      ];
    }
    const items = await Reflection.find(filter).sort({ dateKey: -1 }).limit(100);
    return sendSuccess(res, { data: items });
  } catch (err) {
    return next(err);
  }
};

exports.getReflectionByDate = async (req, res, next) => {
  try {
    const dateKey = req.params.dateKey || toDateKey();
    if (!isValidDateKey(dateKey)) return next(new AppError('Invalid date format.', 400));

    const item = await Reflection.findOne({ userId: req.user._id, dateKey });
    return sendSuccess(res, { data: item });
  } catch (err) {
    return next(err);
  }
};

exports.createReflection = async (req, res, next) => {
  try {
    const dateKey = req.body.dateKey || toDateKey();
    if (!isValidDateKey(dateKey)) return next(new AppError('Invalid date format.', 400));

    const doc = await Reflection.create({
      userId: req.user._id,
      dateKey,
      moodScore: req.body.moodScore ?? 7,
      moodCategory: req.body.moodCategory || 'Calm',
      wentWell: req.body.wentWell || '',
      proudOf: req.body.proudOf || '',
      gratefulFor: Array.isArray(req.body.gratefulFor) ? req.body.gratefulFor.slice(0, 5) : [],
      difficult: req.body.difficult || '',
      lesson: req.body.lesson || '',
      winOfToday: req.body.winOfToday || '',
      tomorrowFocus: req.body.tomorrowFocus || '',
    });

    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { statusCode: 201, message: 'Reflection saved.', data: doc });
  } catch (err) {
    return next(err); // Duplicate userId+dateKey yields 409
  }
};

exports.upsertReflection = async (req, res, next) => {
  try {
    const dateKey = req.params.dateKey || req.body.dateKey || toDateKey();
    if (!isValidDateKey(dateKey)) return next(new AppError('Invalid date format.', 400));

    const update = {
      moodScore: Math.max(1, Math.min(10, Number(req.body.moodScore) || 7)),
      moodCategory: req.body.moodCategory || 'Calm',
      wentWell: req.body.wentWell || '',
      proudOf: req.body.proudOf || '',
      gratefulFor: Array.isArray(req.body.gratefulFor) ? req.body.gratefulFor.slice(0, 5) : [],
      difficult: req.body.difficult || '',
      lesson: req.body.lesson || '',
      winOfToday: req.body.winOfToday || '',
      tomorrowFocus: req.body.tomorrowFocus || '',
    };

    const doc = await Reflection.findOneAndUpdate(
      { userId: req.user._id, dateKey },
      { $set: update, $setOnInsert: { userId: req.user._id, dateKey } },
      { new: true, upsert: true, runValidators: true }
    );

    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { message: 'Reflection saved.', data: doc });
  } catch (err) {
    return next(err);
  }
};

exports.deleteReflection = async (req, res, next) => {
  try {
    const deleted = await Reflection.findOneAndDelete({
      userId: req.user._id,
      dateKey: req.params.dateKey,
    });
    if (!deleted) return next(new AppError('Reflection not found.', 404));

    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { message: 'Reflection deleted.' });
  } catch (err) {
    return next(err);
  }
};

exports.getMonthlyReflection = async (req, res, next) => {
  try {
    const now = new Date();
    const year = parseInt(req.query.year, 10) || now.getFullYear();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;

    const doc = await MonthlyReflection.findOne({ userId: req.user._id, year, month });
    return sendSuccess(res, {
      data: doc || {
        year,
        month,
        intention: '',
        notes: '',
        wentWell: '',
        notAsPlanned: '',
        accomplished: '',
        improve: '',
      },
    });
  } catch (err) {
    return next(err);
  }
};

exports.saveMonthlyReflection = async (req, res, next) => {
  try {
    const year = parseInt(req.body.year, 10);
    const month = parseInt(req.body.month, 10);
    if (!year || !month || month < 1 || month > 12) {
      return next(new AppError('Valid year and month are required.', 400));
    }

    const doc = await MonthlyReflection.findOneAndUpdate(
      { userId: req.user._id, year, month },
      {
        $set: {
          intention: req.body.intention || '',
          notes: req.body.notes || '',
          wentWell: req.body.wentWell || '',
          notAsPlanned: req.body.notAsPlanned || '',
          accomplished: req.body.accomplished || '',
          improve: req.body.improve || '',
        },
        $setOnInsert: { userId: req.user._id, year, month },
      },
      { new: true, upsert: true, runValidators: true }
    );

    return sendSuccess(res, { message: 'Monthly reflection saved.', data: doc });
  } catch (err) {
    return next(err);
  }
};
