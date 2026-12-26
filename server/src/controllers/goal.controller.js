const Goal = require('../models/Goal');
const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { invalidateUserDashboard } = require('../services/cache.service');

exports.listGoals = async (req, res, next) => {
  try {
    const { status, category, search } = req.query;
    const filter = { userId: req.user._id };

    if (status && ['Active', 'Completed', 'Archived'].includes(status)) {
      filter.status = status;
    }
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (search && String(search).trim()) {
      filter.title = { $regex: String(search).trim(), $options: 'i' };
    }

    const goals = await Goal.find(filter).sort({ createdAt: -1 });
    return sendSuccess(res, { data: goals });
  } catch (err) {
    return next(err);
  }
};

exports.getGoal = async (req, res, next) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, userId: req.user._id });
    if (!goal) return next(new AppError('Goal not found.', 404));

    const linkedTasks = await Task.find({ userId: req.user._id, goalId: goal._id }).sort({
      dueDate: 1,
      createdAt: -1,
    });

    return sendSuccess(res, { data: { goal, linkedTasks } });
  } catch (err) {
    return next(err);
  }
};

exports.createGoal = async (req, res, next) => {
  try {
    const {
      title,
      description = '',
      category = 'Personal',
      startDate = '',
      deadline = '',
      priority = 'Medium',
      progress = 0,
      milestones = [],
    } = req.body;

    const goal = await Goal.create({
      userId: req.user._id,
      title,
      description,
      category,
      startDate,
      deadline,
      priority,
      progress: Math.max(0, Math.min(100, Number(progress) || 0)),
      milestones: Array.isArray(milestones)
        ? milestones.filter((m) => m && m.title).map((m) => ({
            title: String(m.title).trim(),
            completed: Boolean(m.completed),
            dueDate: m.dueDate || '',
          }))
        : [],
    });

    // Persist custom category if new
    const builtIn = ['Academic', 'Career', 'Fitness', 'Personal', 'Financial', 'Custom'];
    if (category && !builtIn.includes(category) && !req.user.customCategories.includes(category)) {
      req.user.customCategories.push(category);
      await req.user.save();
    }

    await invalidateUserDashboard(req.user._id);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Goal created.',
      data: goal,
    });
  } catch (err) {
    return next(err);
  }
};

exports.updateGoal = async (req, res, next) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, userId: req.user._id });
    if (!goal) return next(new AppError('Goal not found.', 404));

    const fields = ['title', 'description', 'category', 'startDate', 'deadline', 'priority', 'status'];
    for (const f of fields) {
      if (req.body[f] !== undefined) goal[f] = req.body[f];
    }

    if (req.body.progress !== undefined) {
      goal.progress = Math.max(0, Math.min(100, Number(req.body.progress) || 0));
    }

    if (Array.isArray(req.body.milestones)) {
      goal.milestones = req.body.milestones
        .filter((m) => m && m.title)
        .map((m) => ({
          _id: m._id,
          title: String(m.title).trim(),
          completed: Boolean(m.completed),
          dueDate: m.dueDate || '',
        }));
    }

    if (goal.status === 'Completed') {
      goal.progress = 100;
      goal.completedAt = goal.completedAt || new Date();
    } else if (goal.status === 'Active') {
      goal.completedAt = null;
    }

    await goal.save();
    await invalidateUserDashboard(req.user._id);

    return sendSuccess(res, { message: 'Goal updated.', data: goal });
  } catch (err) {
    return next(err);
  }
};

exports.deleteGoal = async (req, res, next) => {
  try {
    const deleted = await Goal.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) return next(new AppError('Goal not found.', 404));

    await Task.updateMany({ userId: req.user._id, goalId: deleted._id }, { goalId: null });
    await invalidateUserDashboard(req.user._id);

    return sendSuccess(res, { message: 'Goal deleted.' });
  } catch (err) {
    return next(err);
  }
};

exports.addCustomCategory = async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return next(new AppError('Category name is required.', 400));

    if (!req.user.customCategories.includes(name)) {
      req.user.customCategories.push(name);
      await req.user.save();
    }

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Category added.',
      data: { customCategories: req.user.customCategories },
    });
  } catch (err) {
    return next(err);
  }
};
