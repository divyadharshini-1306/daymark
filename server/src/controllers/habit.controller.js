const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const {
  calculateStreak,
  formatDateKey,
  getDaysInMonth,
  isFutureDateKey,
  isValidDateKey,
  toDateKey,
} = require('../utils/dateUtils');
const { invalidateUserDashboard } = require('../services/cache.service');

exports.listHabits = async (req, res, next) => {
  try {
    const includeArchived = req.query.includeArchived === 'true';
    const filter = { userId: req.user._id };
    if (!includeArchived) filter.archived = false;
    const habits = await Habit.find(filter).sort({ archived: 1, sortOrder: 1, createdAt: 1 });
    return sendSuccess(res, { data: habits });
  } catch (err) {
    return next(err);
  }
};

exports.getMonthlyBoard = async (req, res, next) => {
  try {
    const now = new Date();
    const year = parseInt(req.query.year, 10) || now.getFullYear();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;

    if (month < 1 || month > 12 || year < 2000 || year > 2100) {
      return next(new AppError('Invalid year or month parameter.', 400));
    }

    const daysInMonth = getDaysInMonth(year, month);
    const startKey = formatDateKey(year, month, 1);
    const endKey = formatDateKey(year, month, daysInMonth);
    const todayKey = toDateKey();

    const includeArchived = req.query.includeArchived === 'true';
    const habitFilter = { userId: req.user._id };
    if (!includeArchived) habitFilter.archived = false;

    const [habits, monthLogs, allLogs] = await Promise.all([
      Habit.find(habitFilter).sort({ sortOrder: 1, createdAt: 1 }),
      HabitLog.find({
        userId: req.user._id,
        completed: true,
        dateKey: { $gte: startKey, $lte: endKey },
      }).select('habitId dateKey'),
      HabitLog.find({
        userId: req.user._id,
        completed: true,
        dateKey: { $lte: todayKey },
      }).select('habitId dateKey'),
    ]);

    const logMap = {};
    for (const log of monthLogs) {
      logMap[`${String(log.habitId)}:${log.dateKey}`] = true;
    }

    const allByHabit = new Map();
    for (const log of allLogs) {
      const id = String(log.habitId);
      if (!allByHabit.has(id)) allByHabit.set(id, []);
      allByHabit.get(id).push(log.dateKey);
    }

    // Count elapsed non-future days in selected month
    let elapsedDays = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      if (!isFutureDateKey(formatDateKey(year, month, d))) elapsedDays += 1;
    }

    const enrichedHabits = habits.map((h) => {
      const id = String(h._id);
      const completedInMonth = monthLogs.filter((l) => String(l.habitId) === id).length;
      const denom = Math.max(1, Math.min(elapsedDays || daysInMonth, h.targetPerMonth || daysInMonth));
      const completionRate = elapsedDays > 0 ? Math.min(100, Math.round((completedInMonth / denom) * 100)) : 0;
      const streak = calculateStreak(allByHabit.get(id) || [], todayKey);

      return {
        ...h.toObject(),
        completedInMonth,
        completionRate,
        streak,
      };
    });

    return sendSuccess(res, {
      data: {
        year,
        month,
        daysInMonth,
        elapsedDays,
        habits: enrichedHabits,
        logs: logMap,
      },
    });
  } catch (err) {
    return next(err);
  }
};

exports.createHabit = async (req, res, next) => {
  try {
    const {
      name,
      category = 'Personal',
      icon = 'check',
      frequency = 'daily',
      targetPerMonth = 30,
    } = req.body;

    const count = await Habit.countDocuments({ userId: req.user._id });
    const habit = await Habit.create({
      userId: req.user._id,
      name,
      category,
      icon,
      frequency,
      targetPerMonth: Math.max(1, Math.min(31, Number(targetPerMonth) || 30)),
      sortOrder: count,
    });

    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { statusCode: 201, message: 'Habit created.', data: habit });
  } catch (err) {
    return next(err);
  }
};

exports.updateHabit = async (req, res, next) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, userId: req.user._id });
    if (!habit) return next(new AppError('Habit not found.', 404));

    const fields = ['name', 'category', 'icon', 'frequency', 'archived', 'sortOrder'];
    for (const f of fields) {
      if (req.body[f] !== undefined) habit[f] = req.body[f];
    }
    if (req.body.targetPerMonth !== undefined) {
      habit.targetPerMonth = Math.max(1, Math.min(31, Number(req.body.targetPerMonth) || 30));
    }

    await habit.save();
    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { message: 'Habit updated.', data: habit });
  } catch (err) {
    return next(err);
  }
};

exports.deleteHabit = async (req, res, next) => {
  try {
    const deleted = await Habit.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) return next(new AppError('Habit not found.', 404));

    await HabitLog.deleteMany({ userId: req.user._id, habitId: deleted._id });
    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { message: 'Habit deleted.' });
  } catch (err) {
    return next(err);
  }
};

exports.createHabitLog = async (req, res, next) => {
  try {
    const { habitId, dateKey } = req.body;
    if (!isValidDateKey(dateKey)) {
      return next(new AppError('Invalid dateKey format. Expected YYYY-MM-DD.', 400));
    }
    if (isFutureDateKey(dateKey)) {
      return next(new AppError('Cannot mark future dates as completed.', 400));
    }

    const habit = await Habit.findOne({ _id: habitId, userId: req.user._id });
    if (!habit) return next(new AppError('Habit not found.', 404));

    const log = await HabitLog.create({
      userId: req.user._id,
      habitId: habit._id,
      dateKey,
      completed: true,
    });

    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { statusCode: 201, message: 'Habit logged.', data: log });
  } catch (err) {
    return next(err); // Mongoose 11000 automatically maps to HTTP 409
  }
};

exports.toggleHabitLog = async (req, res, next) => {
  try {
    const { habitId, dateKey } = req.body;
    if (!isValidDateKey(dateKey)) {
      return next(new AppError('Invalid dateKey format. Expected YYYY-MM-DD.', 400));
    }
    if (isFutureDateKey(dateKey)) {
      return next(new AppError('Cannot mark future dates as completed.', 400));
    }

    const habit = await Habit.findOne({ _id: habitId, userId: req.user._id });
    if (!habit) return next(new AppError('Habit not found.', 404));

    const existing = await HabitLog.findOne({ userId: req.user._id, habitId: habit._id, dateKey });
    let completed = false;
    if (existing) {
      await HabitLog.deleteOne({ _id: existing._id });
      completed = false;
    } else {
      await HabitLog.create({ userId: req.user._id, habitId: habit._id, dateKey, completed: true });
      completed = true;
    }

    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, {
      message: completed ? 'Habit marked complete.' : 'Habit completion removed.',
      data: { habitId: String(habit._id), dateKey, completed },
    });
  } catch (err) {
    return next(err);
  }
};
