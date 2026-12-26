const Session = require('../models/Session');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');

exports.listSessions = async (req, res, next) => {
  try {
    const sessions = await Session.find({
      userId: req.user._id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    })
      .sort({ lastActiveAt: -1 })
      .select('userAgent ipAddress rememberMe expiresAt lastActiveAt createdAt');

    const data = sessions.map((s) => ({
      _id: s._id,
      userAgent: s.userAgent,
      ipAddress: s.ipAddress,
      rememberMe: s.rememberMe,
      expiresAt: s.expiresAt,
      lastActiveAt: s.lastActiveAt,
      createdAt: s.createdAt,
      isCurrent: String(s._id) === String(req.sessionId),
    }));

    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
};

exports.revokeSession = async (req, res, next) => {
  try {
    const session = await Session.findOne({
      _id: req.params.id,
      userId: req.user._id,
      revokedAt: null,
    });

    if (!session) {
      return next(new AppError('Session not found.', 404));
    }

    session.revokedAt = new Date();
    await session.save();

    return sendSuccess(res, {
      message: 'Session revoked.',
      data: { revokedSessionId: session._id },
    });
  } catch (err) {
    return next(err);
  }
};

exports.revokeOtherSessions = async (req, res, next) => {
  try {
    const result = await Session.updateMany(
      {
        userId: req.user._id,
        _id: { $ne: req.sessionId },
        revokedAt: null,
      },
      { revokedAt: new Date() }
    );

    return sendSuccess(res, {
      message: `Logged out of ${result.modifiedCount} other session(s).`,
      data: { revokedCount: result.modifiedCount },
    });
  } catch (err) {
    return next(err);
  }
};
