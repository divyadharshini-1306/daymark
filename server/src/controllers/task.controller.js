const Task = require('../models/Task');
const Goal = require('../models/Goal');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { toDateKey } = require('../utils/dateUtils');
const { invalidateUserDashboard } = require('../services/cache.service');

exports.listTasks = async (req, res, next) => {
  try {
    const filter = { userId: req.user._id };
    if (req.query.dueDate) filter.dueDate = req.query.dueDate;
    if (req.query.goalId) filter.goalId = req.query.goalId;

    const tasks = await Task.find(filter).sort({ completed: 1, dueDate: 1, createdAt: 1 });
    return sendSuccess(res, { data: tasks });
  } catch (err) {
    return next(err);
  }
};

exports.createTask = async (req, res, next) => {
  try {
    const { title, dueDate, dueTime = '', priority = 'Medium', goalId = null } = req.body;

    if (goalId) {
      const ownedGoal = await Goal.findOne({ _id: goalId, userId: req.user._id });
      if (!ownedGoal) return next(new AppError('Linked goal not found.', 404));
    }

    const task = await Task.create({
      userId: req.user._id,
      title,
      dueDate: dueDate || toDateKey(),
      dueTime,
      priority,
      goalId: goalId || null,
    });

    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { statusCode: 201, message: 'Task added.', data: task });
  } catch (err) {
    return next(err);
  }
};

exports.updateTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
    if (!task) return next(new AppError('Task not found.', 404));

    if (req.body.title !== undefined) task.title = req.body.title;
    if (req.body.dueDate !== undefined) task.dueDate = req.body.dueDate;
    if (req.body.dueTime !== undefined) task.dueTime = req.body.dueTime;
    if (req.body.priority !== undefined) task.priority = req.body.priority;
    if (req.body.goalId !== undefined) task.goalId = req.body.goalId || null;
    if (req.body.completed !== undefined) {
      task.completed = Boolean(req.body.completed);
      task.completedAt = task.completed ? new Date() : null;
    }

    await task.save();
    await invalidateUserDashboard(req.user._id);

    return sendSuccess(res, { message: 'Task updated.', data: task });
  } catch (err) {
    return next(err);
  }
};

exports.deleteTask = async (req, res, next) => {
  try {
    const deleted = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!deleted) return next(new AppError('Task not found.', 404));

    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { message: 'Task deleted.' });
  } catch (err) {
    return next(err);
  }
};
