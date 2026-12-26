const User = require('../models/User');
const Session = require('../models/Session');
const AppError = require('../utils/AppError');
const { ACCESS_COOKIE, verifyAccessToken } = require('../utils/tokens');

/**
 * Protects routes by validating the HTTP-only access JWT cookie AND ensuring
 * the corresponding MongoDB Session has not been revoked or expired.
 */
async function requireAuth(req, _res, next) {
  try {
    let token = req.cookies?.[ACCESS_COOKIE];

    // Also allow Bearer header solely for automated API tools if needed
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.slice(7).trim();
    }

    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      return next(new AppError('Your session token is invalid or expired.', 401));
    }

    if (payload.type !== 'access' || !payload.sub || !payload.sid) {
      return next(new AppError('Invalid authentication token.', 401));
    }

    const session = await Session.findOne({
      _id: payload.sid,
      userId: payload.sub,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      return next(new AppError('Your session has been revoked or expired. Please log in again.', 401));
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      return next(new AppError('Account no longer exists.', 401));
    }

    req.user = user;
    req.session = session;
    req.sessionId = session._id;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = requireAuth;
