const mongoose = require('mongoose');

const DEFAULT_DASHBOARD_SECTIONS = {
  banner: true,
  stats: true,
  priorities: true,
  calendar: true,
  goals: true,
  habits: true,
  reflection: true,
  reminders: true,
};

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    pendingEmail: {
      type: String,
      lowercase: true,
      trim: true,
      default: null,
    },
    emailChangeTokenHash: { type: String, select: false, default: null },
    emailChangeExpiresAt: { type: Date, select: false, default: null },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    verificationTokenHash: { type: String, select: false, default: null },
    verificationExpiresAt: { type: Date, select: false, default: null },
    passwordResetTokenHash: { type: String, select: false, default: null },
    passwordResetExpiresAt: { type: Date, select: false, default: null },

    // Onboarding & Profile
    onboardingCompleted: { type: Boolean, default: false },
    occupation: { type: String, trim: true, maxlength: 100, default: '' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    dateOfBirth: { type: String, default: '' },
    bio: { type: String, trim: true, maxlength: 600, default: '' },
    timezone: { type: String, trim: true, default: 'UTC' },
    focusAreas: {
      type: [String],
      default: [],
    },
    avatarUrl: { type: String, default: '' },
    customCategories: {
      type: [String],
      default: [],
    },

    // Preferences (persisted in MongoDB)
    preferences: {
      theme: { type: String, enum: ['light', 'dark'], default: 'light' },
      sidebarCollapsed: { type: Boolean, default: false },
      dashboardSections: {
        banner: { type: Boolean, default: DEFAULT_DASHBOARD_SECTIONS.banner },
        stats: { type: Boolean, default: DEFAULT_DASHBOARD_SECTIONS.stats },
        priorities: { type: Boolean, default: DEFAULT_DASHBOARD_SECTIONS.priorities },
        calendar: { type: Boolean, default: DEFAULT_DASHBOARD_SECTIONS.calendar },
        goals: { type: Boolean, default: DEFAULT_DASHBOARD_SECTIONS.goals },
        habits: { type: Boolean, default: DEFAULT_DASHBOARD_SECTIONS.habits },
        reflection: { type: Boolean, default: DEFAULT_DASHBOARD_SECTIONS.reflection },
        reminders: { type: Boolean, default: DEFAULT_DASHBOARD_SECTIONS.reminders },
      },
      dashboardOrder: {
        type: [String],
        default: ['banner', 'stats', 'middle', 'bottom', 'reminders'],
      },
      dashboardStats: {
        tasksCompleted: { type: Boolean, default: true },
        activeGoals: { type: Boolean, default: true },
        currentStreak: { type: Boolean, default: true },
        dailyCompletion: { type: Boolean, default: true },
      },
      notifications: {
        eventReminders: { type: Boolean, default: true },
        goalDeadlines: { type: Boolean, default: true },
        habitReminders: { type: Boolean, default: true },
        dailyReminders: { type: Boolean, default: true },
        weeklySummaries: { type: Boolean, default: false },
      },
      calendar: {
        defaultView: {
          type: String,
          enum: ['dayGridMonth', 'timeGridWeek', 'timeGridDay', 'listWeek'],
          default: 'dayGridMonth',
        },
        firstDayOfWeek: { type: Number, enum: [0, 1], default: 0 },
        defaultReminderMinutes: { type: Number, min: 0, max: 1440, default: 15 },
        visibleCategories: {
          type: [String],
          default: ['Academic', 'Career', 'Fitness', 'Personal', 'Financial', 'General'],
        },
      },
    },

    // Login protection
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },

    // Optional Two-Factor Authentication
    twoFactor: {
      enabled: { type: Boolean, default: false },
      secret: { type: String, select: false, default: null },
      pendingSecret: { type: String, select: false, default: null },
      recoveryCodeHashes: { type: [String], select: false, default: [] },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.verificationTokenHash;
        delete ret.verificationExpiresAt;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpiresAt;
        delete ret.emailChangeTokenHash;
        delete ret.emailChangeExpiresAt;
        if (ret.twoFactor) {
          ret.twoFactor = { enabled: Boolean(ret.twoFactor.enabled) };
        }
        return ret;
      },
    },
  }
);

userSchema.methods.toSafeObject = function toSafeObject() {
  return this.toJSON();
};

module.exports = mongoose.model('User', userSchema);
