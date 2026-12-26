const DailyRequirement = require('../models/DailyRequirement');
const DailyRequirementLog = require('../models/DailyRequirementLog');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { isValidDateKey, toDateKey } = require('../utils/dateUtils');
const { invalidateUserDashboard } = require('../services/cache.service');

exports.listRequirements = async (req, res, next) => {
  try {
    const dateKey = req.query.dateKey || toDateKey();
    const [requirements, logs] = await Promise.all([
      DailyRequirement.find({ userId: req.user._id, active: true }).sort({ createdAt: 1 }),
      DailyRequirementLog.find({ userId: req.user._id, dateKey }),
    ]);

    const logMap = new Map(logs.map((l) => [String(l.requirementId), l]));
    const data = requirements.map((r) => {
      const log = logMap.get(String(r._id));
      const actualValue = log ? log.actualValue : 0;
      const completed = log ? log.completed : actualValue >= r.targetValue;
      return {
        ...r.toObject(),
        dateKey,
        actualValue,
        completed,
        percent: Math.min(100, Math.round((actualValue / r.targetValue) * 100)),
      };
    });

    const completedCount = data.filter((d) => d.completed).length;
    return sendSuccess(res, {
      data: {
        dateKey,
        items: data,
        completedCount,
        totalCount: data.length,
        completionRate: data.length > 0 ? Math.round((completedCount / data.length) * 100) : 0,
      },
    });
  } catch (err) {
    return next(err);
  }
};

exports.createRequirement = async (req, res, next) => {
  try {
    const item = await DailyRequirement.create({
      userId: req.user._id,
      name: req.body.name,
      unit: req.body.unit || 'units',
      targetValue: Number(req.body.targetValue),
      icon: req.body.icon || 'activity',
    });

    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { statusCode: 201, message: 'Daily requirement created.', data: item });
  } catch (err) {
    return next(err);
  }
};

exports.updateRequirement = async (req, res, next) => {
  try {
    const item = await DailyRequirement.findOne({ _id: req.params.id, userId: req.user._id });
    if (!item) return next(new AppError('Daily requirement not found.', 404));

    if (req.body.name !== undefined) item.name = req.body.name;
    if (req.body.unit !== undefined) item.unit = req.body.unit;
    if (req.body.targetValue !== undefined) item.targetValue = Number(req.body.targetValue);
    if (req.body.active !== undefined) item.active = Boolean(req.body.active);

    await item.save();
    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { message: 'Daily requirement updated.', data: item });
  } catch (err) {
    return next(err);
  }
};

exports.deleteRequirement = async (req, res, next) => {
  try {
    const deleted = await DailyRequirement.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deleted) return next(new AppError('Daily requirement not found.', 404));

    await DailyRequirementLog.deleteMany({ userId: req.user._id, requirementId: deleted._id });
    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { message: 'Daily requirement deleted.' });
  } catch (err) {
    return next(err);
  }
};

exports.upsertLog = async (req, res, next) => {
  try {
    const { requirementId, dateKey = toDateKey(), actualValue } = req.body;
    if (!isValidDateKey(dateKey)) return next(new AppError('Invalid date format.', 400));

    const requirement = await DailyRequirement.findOne({
      _id: requirementId,
      userId: req.user._id,
    });
    if (!requirement) return next(new AppError('Daily requirement not found.', 404));

    const val = Math.max(0, Number(actualValue) || 0);
    const completed = req.body.completed !== undefined ? Boolean(req.body.completed) : val >= requirement.targetValue;

    const log = await DailyRequirementLog.findOneAndUpdate(
      { userId: req.user._id, requirementId: requirement._id, dateKey },
      {
        $set: { actualValue: val, completed },
        $setOnInsert: { userId: req.user._id, requirementId: requirement._id, dateKey },
      },
      { new: true, upsert: true }
    );

    await invalidateUserDashboard(req.user._id);
    return sendSuccess(res, { message: 'Daily log updated.', data: log });
  } catch (err) {
    return next(err);
  }
};

exports.getRequirementHistory = async (req, res, next) => {
  try {
    const requirement = await DailyRequirement.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!requirement) return next(new AppError('Daily requirement not found.', 404));

    const history = await DailyRequirementLog.find({
      userId: req.user._id,
      requirementId: requirement._id,
    })
      .sort({ dateKey: -1 })
      .limit(30);

    return sendSuccess(res, { data: { requirement, history } });
  } catch (err) {
    return next(err);
  }
};
