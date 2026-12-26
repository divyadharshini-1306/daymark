const bcrypt = require('bcrypt');
const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Session = require('../models/Session');
const Goal = require('../models/Goal');
const Task = require('../models/Task');
const Habit = require('../models/Habit');
const HabitLog = require('../models/HabitLog');
const Event = require('../models/Event');
const Reflection = require('../models/Reflection');
const MonthlyReflection = require('../models/MonthlyReflection');
const DailyRequirement = require('../models/DailyRequirement');
const DailyRequirementLog = require('../models/DailyRequirementLog');
const Notification = require('../models/Notification');
const AppError = require('../utils/AppError');
const env = require('../config/env');
const { sendSuccess } = require('../utils/apiResponse');
const { clearAuthCookies, generateOpaqueToken, hashOpaqueToken } = require('../utils/tokens');
const {
  buildOtpAuthUrl,
  generateRecoveryCodes,
  generateTotpSecret,
  verifyTotpCode,
} = require('../utils/totp');
const { invalidateUserDashboard } = require('../services/cache.service');

exports.getProfile = async (req, res) => {
  const activeGoals = await Goal.find({ userId: req.user._id, status: 'Active' })
    .sort({ createdAt: -1 })
    .limit(6);

  return sendSuccess(res, {
    data: {
      user: req.user.toSafeObject(),
      activeGoals,
    },
  });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const allowed = ['fullName', 'occupation', 'location', 'dateOfBirth', 'bio', 'timezone'];
    for (const field of allowed) {
      if (typeof req.body[field] === 'string') {
        req.user[field] = req.body[field].trim();
      }
    }
    if (Array.isArray(req.body.focusAreas)) {
      req.user.focusAreas = req.body.focusAreas.map((s) => String(s).trim()).filter(Boolean).slice(0, 12);
    }
    await req.user.save();
    return sendSuccess(res, {
      message: 'Profile updated.',
      data: { user: req.user.toSafeObject() },
    });
  } catch (err) {
    return next(err);
  }
};

exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new AppError('Please select a valid image file (PNG, JPG, or WebP, max 2 MB).', 400));
    }

    // Remove previous local avatar if it exists
    if (req.user.avatarUrl && req.user.avatarUrl.startsWith('/uploads/')) {
      const oldPath = path.join(__dirname, '../..', req.user.avatarUrl);
      if (fs.existsSync(oldPath)) {
        fs.unlink(oldPath, () => {});
      }
    }

    req.user.avatarUrl = `/uploads/${req.file.filename}`;
    await req.user.save();

    return sendSuccess(res, {
      message: 'Profile picture updated.',
      data: { user: req.user.toSafeObject(), avatarUrl: req.user.avatarUrl },
    });
  } catch (err) {
    return next(err);
  }
};

exports.updatePreferences = async (req, res, next) => {
  try {
    const {
      theme,
      sidebarCollapsed,
      dashboardSections,
      dashboardOrder,
      dashboardStats,
      notifications,
      calendar,
      timezone,
    } = req.body;

    const prefs = req.user.preferences;
    if (theme === 'light' || theme === 'dark') prefs.theme = theme;
    if (typeof sidebarCollapsed === 'boolean') prefs.sidebarCollapsed = sidebarCollapsed;
    if (dashboardSections && typeof dashboardSections === 'object') {
      Object.keys(dashboardSections).forEach((k) => {
        if (typeof dashboardSections[k] === 'boolean' && k in prefs.dashboardSections) {
          prefs.dashboardSections[k] = dashboardSections[k];
        }
      });
    }
    if (Array.isArray(dashboardOrder)) {
      prefs.dashboardOrder = dashboardOrder.map(String);
    }
    if (dashboardStats && typeof dashboardStats === 'object') {
      Object.keys(dashboardStats).forEach((k) => {
        if (typeof dashboardStats[k] === 'boolean' && k in prefs.dashboardStats) {
          prefs.dashboardStats[k] = dashboardStats[k];
        }
      });
    }
    if (notifications && typeof notifications === 'object') {
      Object.keys(notifications).forEach((k) => {
        if (typeof notifications[k] === 'boolean' && k in prefs.notifications) {
          prefs.notifications[k] = notifications[k];
        }
      });
    }
    if (calendar && typeof calendar === 'object') {
      if (['dayGridMonth', 'timeGridWeek', 'timeGridDay', 'listWeek'].includes(calendar.defaultView)) {
        prefs.calendar.defaultView = calendar.defaultView;
      }
      if (calendar.firstDayOfWeek === 0 || calendar.firstDayOfWeek === 1) {
        prefs.calendar.firstDayOfWeek = calendar.firstDayOfWeek;
      }
      if (typeof calendar.defaultReminderMinutes === 'number') {
        prefs.calendar.defaultReminderMinutes = Math.max(0, Math.min(1440, calendar.defaultReminderMinutes));
      }
      if (Array.isArray(calendar.visibleCategories)) {
        prefs.calendar.visibleCategories = calendar.visibleCategories.map(String);
      }
    }
    if (typeof timezone === 'string' && timezone.trim()) {
      req.user.timezone = timezone.trim();
    }

    req.user.markModified('preferences');
    await req.user.save();

    return sendSuccess(res, {
      message: 'Preferences saved.',
      data: { user: req.user.toSafeObject() },
    });
  } catch (err) {
    return next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+passwordHash');

    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      return next(new AppError('Current password is incorrect.', 401));
    }

    if (currentPassword === newPassword) {
      return next(new AppError('New password must be different from your current password.', 400));
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    // Revoke all other sessions
    await Session.updateMany(
      { userId: user._id, _id: { $ne: req.sessionId }, revokedAt: null },
      { revokedAt: new Date() }
    );

    return sendSuccess(res, {
      message: 'Password updated and other sessions logged out.',
    });
  } catch (err) {
    return next(err);
  }
};

exports.requestEmailChange = async (req, res, next) => {
  try {
    const { newEmail, currentPassword } = req.body;
    const normalized = String(newEmail).trim().toLowerCase();

    const user = await User.findById(req.user._id).select('+passwordHash');
    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      return next(new AppError('Current password is incorrect.', 401));
    }

    const exists = await User.findOne({ email: normalized });
    if (exists) {
      return next(new AppError('That email address is already in use.', 409));
    }

    const token = generateOpaqueToken(20);
    user.pendingEmail = normalized;
    user.emailChangeTokenHash = hashOpaqueToken(token);
    user.emailChangeExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    return sendSuccess(res, {
      message: 'Email change requested. Confirm using the verification token. (No SMTP configured on localhost.)',
      data: {
        pendingEmail: normalized,
        emailDelivery: 'not_configured',
        devEmailChangeToken: env.isProd ? undefined : token,
      },
    });
  } catch (err) {
    return next(err);
  }
};

exports.confirmEmailChange = async (req, res, next) => {
  try {
    const { token } = req.body;
    const user = await User.findById(req.user._id).select('+emailChangeTokenHash +emailChangeExpiresAt');
    if (
      !user.pendingEmail ||
      !user.emailChangeTokenHash ||
      user.emailChangeExpiresAt < new Date() ||
      user.emailChangeTokenHash !== hashOpaqueToken(token)
    ) {
      return next(new AppError('Email change token is invalid or expired.', 400));
    }

    user.email = user.pendingEmail;
    user.pendingEmail = null;
    user.emailChangeTokenHash = null;
    user.emailChangeExpiresAt = null;
    user.emailVerified = true;
    await user.save();

    return sendSuccess(res, {
      message: 'Email updated successfully.',
      data: { user: user.toSafeObject() },
    });
  } catch (err) {
    return next(err);
  }
};

exports.setupTwoFactor = async (req, res, next) => {
  try {
    const secret = generateTotpSecret();
    const user = await User.findById(req.user._id).select('+twoFactor.pendingSecret');
    user.twoFactor.pendingSecret = secret;
    await user.save();

    return sendSuccess(res, {
      message: 'Add this secret to your authenticator app, then verify with a 6-digit code.',
      data: {
        secret,
        otpauthUrl: buildOtpAuthUrl({ secret, email: user.email, issuer: 'Daymark' }),
      },
    });
  } catch (err) {
    return next(err);
  }
};

exports.verifyAndEnableTwoFactor = async (req, res, next) => {
  try {
    const { code } = req.body;
    const user = await User.findById(req.user._id).select(
      '+twoFactor.pendingSecret +twoFactor.secret +twoFactor.recoveryCodeHashes'
    );

    if (!user.twoFactor.pendingSecret) {
      return next(new AppError('Please initiate two-factor setup first.', 400));
    }

    if (!verifyTotpCode(user.twoFactor.pendingSecret, code)) {
      return next(new AppError('Invalid verification code. Please check your authenticator app.', 400));
    }

    const recoveryCodes = generateRecoveryCodes(8);
    user.twoFactor.enabled = true;
    user.twoFactor.secret = user.twoFactor.pendingSecret;
    user.twoFactor.pendingSecret = null;
    user.twoFactor.recoveryCodeHashes = recoveryCodes.map((c) => hashOpaqueToken(c.toUpperCase()));
    await user.save();

    return sendSuccess(res, {
      message: 'Two-factor authentication enabled. Save these recovery codes safely.',
      data: {
        enabled: true,
        recoveryCodes,
      },
    });
  } catch (err) {
    return next(err);
  }
};

exports.disableTwoFactor = async (req, res, next) => {
  try {
    const { currentPassword } = req.body;
    const user = await User.findById(req.user._id).select(
      '+passwordHash +twoFactor.secret +twoFactor.pendingSecret +twoFactor.recoveryCodeHashes'
    );

    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      return next(new AppError('Current password is incorrect.', 401));
    }

    user.twoFactor.enabled = false;
    user.twoFactor.secret = null;
    user.twoFactor.pendingSecret = null;
    user.twoFactor.recoveryCodeHashes = [];
    await user.save();

    return sendSuccess(res, {
      message: 'Two-factor authentication disabled.',
      data: { enabled: false },
    });
  } catch (err) {
    return next(err);
  }
};

exports.exportPersonalData = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [
      goals,
      tasks,
      habits,
      habitLogs,
      events,
      reflections,
      monthlyReflections,
      dailyRequirements,
      dailyRequirementLogs,
      notifications,
    ] = await Promise.all([
      Goal.find({ userId }),
      Task.find({ userId }),
      Habit.find({ userId }),
      HabitLog.find({ userId }),
      Event.find({ userId }),
      Reflection.find({ userId }),
      MonthlyReflection.find({ userId }),
      DailyRequirement.find({ userId }),
      DailyRequirementLog.find({ userId }),
      Notification.find({ userId }),
    ]);

    const exportPayload = {
      exportedAt: new Date().toISOString(),
      app: 'DAYMARK',
      profile: req.user.toSafeObject(),
      goals,
      tasks,
      habits,
      habitLogs,
      events,
      reflections,
      monthlyReflections,
      dailyRequirements,
      dailyRequirementLogs,
      notifications,
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="daymark-personal-data.json"');
    return res.status(200).send(JSON.stringify(exportPayload, null, 2));
  } catch (err) {
    return next(err);
  }
};

exports.deleteAccount = async (req, res, next) => {
  try {
    const { currentPassword, confirmation } = req.body;
    if (confirmation !== 'DELETE') {
      return next(new AppError('Please type DELETE to confirm account deletion.', 400));
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      return next(new AppError('Current password is incorrect.', 401));
    }

    const userId = user._id;
    await Promise.all([
      Goal.deleteMany({ userId }),
      Task.deleteMany({ userId }),
      Habit.deleteMany({ userId }),
      HabitLog.deleteMany({ userId }),
      Event.deleteMany({ userId }),
      Reflection.deleteMany({ userId }),
      MonthlyReflection.deleteMany({ userId }),
      DailyRequirement.deleteMany({ userId }),
      DailyRequirementLog.deleteMany({ userId }),
      Notification.deleteMany({ userId }),
      Session.deleteMany({ userId }),
      User.deleteOne({ _id: userId }),
    ]);

    await invalidateUserDashboard(userId);
    clearAuthCookies(res);

    return sendSuccess(res, {
      message: 'Your account and all associated data have been permanently deleted.',
    });
  } catch (err) {
    return next(err);
  }
};
