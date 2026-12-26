const bcrypt = require('bcrypt');
const User = require('../models/User');
const Session = require('../models/Session');
const AppError = require('../utils/AppError');
const env = require('../config/env');
const { sendSuccess } = require('../utils/apiResponse');
const {
  REFRESH_COOKIE,
  clearAuthCookies,
  generateOpaqueToken,
  hashOpaqueToken,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require('../utils/tokens');
const { verifyTotpCode } = require('../utils/totp');

const BCRYPT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

async function createSessionAndCookies(req, res, user, rememberMe = false) {
  const expiresMs = (rememberMe ? 30 : 7) * 24 * 60 * 60 * 1000;
  const session = await Session.create({
    userId: user._id,
    refreshTokenHash: 'pending',
    userAgent: (req.headers['user-agent'] || 'Unknown browser').slice(0, 200),
    ipAddress: req.ip || req.socket?.remoteAddress || '127.0.0.1',
    rememberMe: Boolean(rememberMe),
    expiresAt: new Date(Date.now() + expiresMs),
    lastActiveAt: new Date(),
  });

  const accessToken = signAccessToken({ userId: user._id, sessionId: session._id });
  const refreshToken = signRefreshToken({
    userId: user._id,
    sessionId: session._id,
    rememberMe: Boolean(rememberMe),
  });

  session.refreshTokenHash = hashOpaqueToken(refreshToken);
  await session.save();

  setAuthCookies(res, { accessToken, refreshToken, rememberMe: Boolean(rememberMe) });
  return session;
}

exports.register = async (req, res, next) => {
  try {
    const { fullName, email, password, acceptTerms } = req.body;
    if (!acceptTerms) {
      return next(new AppError('Please accept the terms to create your account.', 400));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return next(new AppError('An account with this email already exists.', 409));
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const verificationToken = generateOpaqueToken(24);

    const user = await User.create({
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      passwordHash,
      emailVerified: false,
      verificationTokenHash: hashOpaqueToken(verificationToken),
      verificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const session = await createSessionAndCookies(req, res, user, false);

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Account created successfully.',
      data: {
        user: user.toSafeObject(),
        sessionId: session._id,
        // Honest localhost development helper — no SMTP email provider configured
        emailDelivery: 'not_configured',
        devVerificationToken: env.isProd ? undefined : verificationToken,
      },
    });
  } catch (err) {
    return next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password, rememberMe = false, twoFactorCode } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select(
      '+passwordHash +twoFactor.secret +twoFactor.recoveryCodeHashes'
    );

    if (!user) {
      return next(new AppError('Invalid email or password.', 401));
    }

    if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
      const mins = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
      return next(
        new AppError(`Too many failed attempts. Account temporarily locked for ${mins} minute(s).`, 423)
      );
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      return next(new AppError('Invalid email or password.', 401));
    }

    // Optional Two-Factor Authentication check
    if (user.twoFactor?.enabled) {
      if (!twoFactorCode) {
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Two-factor authentication code required.',
          data: { requiresTwoFactor: true },
        });
      }

      const codeClean = String(twoFactorCode).trim();
      const totpOk = user.twoFactor.secret && verifyTotpCode(user.twoFactor.secret, codeClean);
      let recoveryMatched = false;

      if (!totpOk && Array.isArray(user.twoFactor.recoveryCodeHashes)) {
        const hashedInput = hashOpaqueToken(codeClean.toUpperCase());
        const idx = user.twoFactor.recoveryCodeHashes.indexOf(hashedInput);
        if (idx !== -1) {
          recoveryMatched = true;
          user.twoFactor.recoveryCodeHashes.splice(idx, 1); // single-use recovery code
        }
      }

      if (!totpOk && !recoveryMatched) {
        return next(new AppError('Invalid two-factor authentication or recovery code.', 401));
      }
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    const session = await createSessionAndCookies(req, res, user, rememberMe);

    return sendSuccess(res, {
      message: 'Logged in successfully.',
      data: {
        user: user.toSafeObject(),
        sessionId: session._id,
        requiresTwoFactor: false,
      },
    });
  } catch (err) {
    return next(err);
  }
};

exports.logout = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.[REFRESH_COOKIE];
    if (refreshToken) {
      try {
        const payload = verifyRefreshToken(refreshToken);
        if (payload.sid) {
          await Session.findByIdAndUpdate(payload.sid, { revokedAt: new Date() });
        }
      } catch {
        // Ignore invalid cookie during logout
      }
    }
    if (req.sessionId) {
      await Session.findByIdAndUpdate(req.sessionId, { revokedAt: new Date() });
    }
    clearAuthCookies(res);
    return sendSuccess(res, { message: 'Logged out successfully.' });
  } catch (err) {
    return next(err);
  }
};

exports.refresh = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.[REFRESH_COOKIE];
    if (!refreshToken) {
      return next(new AppError('No active refresh session.', 401));
    }

    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      clearAuthCookies(res);
      return next(new AppError('Refresh session expired. Please log in again.', 401));
    }

    const session = await Session.findOne({
      _id: payload.sid,
      userId: payload.sub,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    }).select('+refreshTokenHash');

    if (!session || session.refreshTokenHash !== hashOpaqueToken(refreshToken)) {
      clearAuthCookies(res);
      return next(new AppError('Session is no longer valid.', 401));
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      clearAuthCookies(res);
      return next(new AppError('Account not found.', 401));
    }

    const newAccess = signAccessToken({ userId: user._id, sessionId: session._id });
    const newRefresh = signRefreshToken({
      userId: user._id,
      sessionId: session._id,
      rememberMe: session.rememberMe,
    });

    session.refreshTokenHash = hashOpaqueToken(newRefresh);
    session.lastActiveAt = new Date();
    await session.save();

    setAuthCookies(res, {
      accessToken: newAccess,
      refreshToken: newRefresh,
      rememberMe: session.rememberMe,
    });

    return sendSuccess(res, {
      message: 'Session refreshed.',
      data: { user: user.toSafeObject(), sessionId: session._id },
    });
  } catch (err) {
    return next(err);
  }
};

exports.me = async (req, res) => {
  return sendSuccess(res, {
    message: 'Authenticated user.',
    data: {
      user: req.user.toSafeObject(),
      sessionId: req.sessionId,
    },
  });
};

exports.verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) return next(new AppError('Verification token is required.', 400));

    const tokenHash = hashOpaqueToken(token);
    const user = await User.findOne({
      verificationTokenHash: tokenHash,
      verificationExpiresAt: { $gt: new Date() },
    }).select('+verificationTokenHash +verificationExpiresAt');

    if (!user) {
      return next(new AppError('Verification link is invalid or expired.', 400));
    }

    user.emailVerified = true;
    user.verificationTokenHash = null;
    user.verificationExpiresAt = null;
    await user.save();

    return sendSuccess(res, {
      message: 'Email verified successfully.',
      data: { user: user.toSafeObject() },
    });
  } catch (err) {
    return next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const normalizedEmail = String(req.body.email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    let devResetToken;
    if (user) {
      const token = generateOpaqueToken(24);
      user.passwordResetTokenHash = hashOpaqueToken(token);
      user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();
      if (!env.isProd) {
        devResetToken = token;
      }
    }

    return sendSuccess(res, {
      message:
        'If an account exists for that email, a reset token has been generated. ' +
        '(Email sending is not configured on localhost.)',
      data: {
        emailDelivery: 'not_configured',
        devResetToken,
      },
    });
  } catch (err) {
    return next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const tokenHash = hashOpaqueToken(token);

    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpiresAt +passwordHash');

    if (!user) {
      return next(new AppError('Password reset token is invalid or expired.', 400));
    }

    user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    user.passwordResetTokenHash = null;
    user.passwordResetExpiresAt = null;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    // Revoke all active sessions after password reset
    await Session.updateMany(
      { userId: user._id, revokedAt: null },
      { revokedAt: new Date() }
    );
    clearAuthCookies(res);

    return sendSuccess(res, {
      message: 'Password reset successfully. Please log in with your new password.',
    });
  } catch (err) {
    return next(err);
  }
};

exports.completeOnboarding = async (req, res, next) => {
  try {
    const {
      fullName,
      occupation,
      timezone,
      focusAreas,
      theme,
      notifications,
    } = req.body;

    const user = req.user;
    if (fullName && fullName.trim().length >= 2) user.fullName = fullName.trim();
    if (typeof occupation === 'string') user.occupation = occupation.trim();
    if (typeof timezone === 'string' && timezone.trim()) user.timezone = timezone.trim();
    if (Array.isArray(focusAreas)) user.focusAreas = focusAreas.slice(0, 10);
    if (theme === 'light' || theme === 'dark') user.preferences.theme = theme;
    if (notifications && typeof notifications === 'object') {
      user.preferences.notifications = {
        ...user.preferences.notifications.toObject?.() || user.preferences.notifications,
        ...notifications,
      };
    }

    user.onboardingCompleted = true;
    await user.save();

    return sendSuccess(res, {
      message: 'Workspace configured successfully.',
      data: { user: user.toSafeObject() },
    });
  } catch (err) {
    return next(err);
  }
};
