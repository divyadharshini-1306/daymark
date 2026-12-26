const Goal = require('../models/Goal');
const Task = require('../models/Task');
const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');
const Event = require('../models/Event');
const Reflection = require('../models/Reflection');
const DailyRequirement = require('../models/DailyRequirement');
const DailyRequirementLog = require('../models/DailyRequirementLog');
const Notification = require('../models/Notification');
const cache = require('./cache.service');
const {
  calculateStreak,
  formatDateKey,
  getDaysInMonth,
  toDateKey,
} = require('../utils/dateUtils');

async function computeCurrentBestStreak(userId, todayKey) {
  const habits = await Habit.find({ userId, archived: false }).select('_id');
  if (habits.length === 0) return 0;

  const habitIds = habits.map((h) => h._id);
  const logs = await HabitLog.find({
    userId,
    habitId: { $in: habitIds },
    completed: true,
    dateKey: { $lte: todayKey },
  }).select('habitId dateKey');

  const byHabit = new Map();
  for (const log of logs) {
    const id = String(log.habitId);
    if (!byHabit.has(id)) byHabit.set(id, []);
    byHabit.get(id).push(log.dateKey);
  }

  let best = 0;
  for (const dates of byHabit.values()) {
    const streak = calculateStreak(dates, todayKey);
    if (streak > best) best = streak;
  }
  return best;
}

async function getDashboardData(userId, dateKeyInput) {
  const todayKey = dateKeyInput || toDateKey();
  const cacheKey = `dashboard:${String(userId)}:${todayKey}`;

  const cached = await cache.getJson(cacheKey);
  if (cached) {
    return { ...cached, cacheHit: true };
  }

  const [y, m] = todayKey.split('-').map(Number);
  const monthPrefix = `${y}-${String(m).padStart(2, '0')}`;
  const monthStart = `${monthPrefix}-01`;
  const monthEnd = formatDateKey(y, m, getDaysInMonth(y, m));

  const [
    todayTasks,
    activeGoals,
    habits,
    monthHabitLogs,
    monthEvents,
    upcomingEvents,
    todayReflection,
    requirements,
    todayReqLogs,
    unreadNotifications,
    currentStreak,
  ] = await Promise.all([
    Task.find({ userId, dueDate: todayKey }).sort({ completed: 1, createdAt: 1 }),
    Goal.find({ userId, status: 'Active' }).sort({ priority: -1, createdAt: -1 }),
    Habit.find({ userId, archived: false }).sort({ sortOrder: 1, createdAt: 1 }),
    HabitLog.find({
      userId,
      completed: true,
      dateKey: { $gte: monthStart, $lte: monthEnd },
    }).select('habitId dateKey'),
    Event.find({
      userId,
      startDate: { $gte: monthStart, $lte: monthEnd },
    }).select('startDate'),
    Event.find({
      userId,
      completed: false,
      startDate: { $gte: todayKey },
    })
      .sort({ startDate: 1, startTime: 1 })
      .limit(6),
    Reflection.findOne({ userId, dateKey: todayKey }),
    DailyRequirement.find({ userId, active: true }).sort({ createdAt: 1 }),
    DailyRequirementLog.find({ userId, dateKey: todayKey }),
    Notification.countDocuments({ userId, read: false }),
    computeCurrentBestStreak(userId, todayKey),
  ]);

  const tasksCompleted = todayTasks.filter((t) => t.completed).length;
  const tasksTotal = todayTasks.length;

  const habitsCompletedToday = monthHabitLogs.filter((l) => l.dateKey === todayKey).length;
  const habitsTotal = habits.length;

  const reqCompletedToday = todayReqLogs.filter((l) => l.completed).length;
  const reqTotal = requirements.length;

  // Daily completion uses real tasks + habits + daily requirements
  const denominator = tasksTotal + habitsTotal + reqTotal;
  const numerator = tasksCompleted + habitsCompletedToday + reqCompletedToday;
  const dailyCompletion = denominator > 0 ? Math.round((numerator / denominator) * 100) : 0;

  const payload = {
    dateKey: todayKey,
    stats: {
      tasksCompleted,
      tasksTotal,
      activeGoals: activeGoals.length,
      currentStreak,
      dailyCompletion,
      habitsCompletedToday,
      habitsTotal,
      unreadNotifications,
    },
    todayTasks,
    activeGoals: activeGoals.slice(0, 5),
    habits: habits.slice(0, 8),
    habitLogs: monthHabitLogs,
    eventDates: Array.from(new Set(monthEvents.map((e) => e.startDate))),
    upcomingReminders: upcomingEvents,
    todayReflection,
    requirementsCount: reqTotal,
    reqCompletedToday,
    cacheHit: false,
  };

  await cache.setJson(cacheKey, payload);
  return payload;
}

module.exports = { getDashboardData, computeCurrentBestStreak };
