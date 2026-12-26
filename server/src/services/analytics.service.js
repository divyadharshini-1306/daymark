const mongoose = require('mongoose');
const Task = require('../models/Task');
const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');
const Goal = require('../models/Goal');
const Reflection = require('../models/Reflection');
const { addDaysToDateKey, toDateKey } = require('../utils/dateUtils');

function resolveDateRange({ range = '30d', startDate, endDate }) {
  const end = endDate && /^\d{4}-\d{2}-\d{2}$/.test(endDate) ? endDate : toDateKey();
  if (range === 'custom' && startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
    return { start: startDate <= end ? startDate : end, end };
  }
  const daysMap = { '7d': 7, '30d': 30, '90d': 90 };
  const days = daysMap[range] || 30;
  return { start: addDaysToDateKey(end, -(days - 1)), end };
}

function enumerateDateKeys(start, end) {
  const dates = [];
  let cursor = start;
  let guard = 0;
  while (cursor <= end && guard < 366) {
    dates.push(cursor);
    cursor = addDaysToDateKey(cursor, 1);
    guard += 1;
  }
  return dates;
}

async function getAnalyticsData(userId, query = {}) {
  const uid = new mongoose.Types.ObjectId(userId);
  const { start, end } = resolveDateRange(query);
  const dateKeys = enumerateDateKeys(start, end);

  const [
    taskAgg,
    habitAgg,
    moodDocs,
    goals,
    activeHabitCount,
  ] = await Promise.all([
    Task.aggregate([
      {
        $match: {
          userId: uid,
          dueDate: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: '$dueDate',
          total: { $sum: 1 },
          completed: { $sum: { $cond: ['$completed', 1, 0] } },
        },
      },
    ]),
    HabitLog.aggregate([
      {
        $match: {
          userId: uid,
          completed: true,
          dateKey: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: '$dateKey',
          completed: { $sum: 1 },
        },
      },
    ]),
    Reflection.find({
      userId: uid,
      dateKey: { $gte: start, $lte: end },
    })
      .sort({ dateKey: 1 })
      .select('dateKey moodScore moodCategory'),
    Goal.find({ userId: uid, status: { $ne: 'Archived' } })
      .sort({ progress: -1 })
      .select('title category status progress deadline'),
    Habit.countDocuments({ userId: uid, archived: false }),
  ]);

  const taskMap = new Map(taskAgg.map((t) => [t._id, t]));
  const habitMap = new Map(habitAgg.map((h) => [h._id, h.completed]));
  const moodMap = new Map(moodDocs.map((r) => [r.dateKey, r]));

  const dailySeries = dateKeys.map((dateKey) => {
    const t = taskMap.get(dateKey) || { total: 0, completed: 0 };
    const hDone = habitMap.get(dateKey) || 0;
    const habitRate = activeHabitCount > 0 ? Math.min(100, Math.round((hDone / activeHabitCount) * 100)) : 0;
    const taskRate = t.total > 0 ? Math.round((t.completed / t.total) * 100) : 0;
    const mood = moodMap.get(dateKey);

    return {
      dateKey,
      label: dateKey.slice(5), // MM-DD
      tasksCompleted: t.completed,
      tasksTotal: t.total,
      taskRate,
      habitsCompleted: hDone,
      habitRate,
      moodScore: mood ? mood.moodScore : null,
      moodCategory: mood ? mood.moodCategory : null,
      activityScore: t.completed + hDone + (mood ? 1 : 0),
    };
  });

  const totalTasks = dailySeries.reduce((acc, d) => acc + d.tasksTotal, 0);
  const completedTasks = dailySeries.reduce((acc, d) => acc + d.tasksCompleted, 0);
  const totalHabitCheckins = dailySeries.reduce((acc, d) => acc + d.habitsCompleted, 0);
  const moodValues = moodDocs.map((m) => m.moodScore);
  const avgMood = moodValues.length
    ? Number((moodValues.reduce((a, b) => a + b, 0) / moodValues.length).toFixed(1))
    : null;
  const avgGoalProgress = goals.length
    ? Math.round(goals.reduce((acc, g) => acc + g.progress, 0) / goals.length)
    : 0;

  return {
    range: { start, end, days: dateKeys.length },
    summary: {
      tasksCompleted: completedTasks,
      tasksTotal: totalTasks,
      taskCompletionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      totalHabitCheckins,
      activeHabits: activeHabitCount,
      habitConsistency:
        activeHabitCount > 0 && dateKeys.length > 0
          ? Math.min(100, Math.round((totalHabitCheckins / (activeHabitCount * dateKeys.length)) * 100))
          : 0,
      averageMood: avgMood,
      reflectionsLogged: moodDocs.length,
      averageGoalProgress: avgGoalProgress,
    },
    weeklyOverview: dailySeries.slice(-7),
    dailySeries,
    goals,
    heatmap: dailySeries.map((d) => ({
      dateKey: d.dateKey,
      count: d.activityScore,
    })),
  };
}

module.exports = { getAnalyticsData, resolveDateRange };
