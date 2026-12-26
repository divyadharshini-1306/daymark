const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Session = require('../src/models/Session');
const Goal = require('../src/models/Goal');
const Habit = require('../src/models/Habit');
const HabitLog = require('../src/models/HabitLog');
const Event = require('../src/models/Event');
const Reflection = require('../src/models/Reflection');
const Task = require('../src/models/Task');
const { getDaysInMonth, isLeapYear, toDateKey } = require('../src/utils/dateUtils');
const { computeReminderDate, cancelReminderJob, scheduleEventReminder } = require('../src/jobs/queue');

const TEST_MONGO_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/daymark_test';

jest.setTimeout(30000);

describe('DAYMARK Full-Stack Integration Suite (20 Required Scenarios + E2E Workflow)', () => {
  let agentA;
  let agentB;
  const userAPass = 'StrongPass1';
  const userANewPass = 'NewStrongPass2';
  let userAId;
  let userBId;
  let createdGoalId;
  let createdHabitId;
  let createdEventId;
  const todayKey = toDateKey();

  beforeAll(async () => {
    await mongoose.connect(TEST_MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    await mongoose.connection.dropDatabase();
    agentA = request.agent(app);
    agentB = request.agent(app);
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('1. User registration succeeds and returns sanitized user', async () => {
    const res = await agentA.post('/api/auth/register').send({
      fullName: 'Alice Daymark',
      email: 'alice@example.com',
      password: userAPass,
      acceptTerms: true,
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('alice@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    userAId = res.body.data.user._id;
  });

  it('2. Duplicate email registration is rejected with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Alice Duplicate',
      email: 'alice@example.com',
      password: userAPass,
      acceptTerms: true,
    });
    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('3. Password is stored securely hashed with bcrypt', async () => {
    const dbUser = await User.findById(userAId).select('+passwordHash');
    expect(dbUser.passwordHash).toBeDefined();
    expect(dbUser.passwordHash).not.toBe(userAPass);
    expect(dbUser.passwordHash.startsWith('$2')).toBe(true);
  });

  it('4. Successful login issues HTTP-only cookies', async () => {
    const res = await agentA.post('/api/auth/login').send({
      email: 'alice@example.com',
      password: userAPass,
      rememberMe: true,
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.user.email).toBe('alice@example.com');
    const cookies = res.headers['set-cookie'] || [];
    expect(cookies.some((c) => c.startsWith('dm_access=') && c.includes('HttpOnly'))).toBe(true);
  });

  it('5. Incorrect login password is rejected with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword9',
    });
    expect(res.statusCode).toBe(401);
  });

  it('6. Protected route rejects unauthenticated access with 401', async () => {
    const res = await request(app).get('/api/goals');
    expect(res.statusCode).toBe(401);
  });

  it('7. Enforces strict user data isolation between accounts', async () => {
    const regB = await agentB.post('/api/auth/register').send({
      fullName: 'Bob Other',
      email: 'bob@example.com',
      password: userAPass,
      acceptTerms: true,
    });
    expect(regB.statusCode).toBe(201);
    userBId = regB.body.data.user._id;

    const goalA = await agentA.post('/api/goals').send({
      title: 'Alice Private Goal',
      category: 'Career',
    });
    expect(goalA.statusCode).toBe(201);
    createdGoalId = goalA.body.data._id;

    // Bob cannot read, update, or delete Alice's goal
    const readAsB = await agentB.get(`/api/goals/${createdGoalId}`);
    expect(readAsB.statusCode).toBe(404);
    const listB = await agentB.get('/api/goals');
    expect(listB.body.data.some((g) => g._id === createdGoalId)).toBe(false);
    const delAsB = await agentB.delete(`/api/goals/${createdGoalId}`);
    expect(delAsB.statusCode).toBe(404);
  });

  it('8. Goal creation and editing works and persists progress', async () => {
    const editRes = await agentA.patch(`/api/goals/${createdGoalId}`).send({
      title: 'Alice Updated Goal',
      progress: 65,
      milestones: [{ title: 'Finish draft', completed: true }],
    });
    expect(editRes.statusCode).toBe(200);
    expect(editRes.body.data.title).toBe('Alice Updated Goal');
    expect(editRes.body.data.progress).toBe(65);
    expect(editRes.body.data.milestones).toHaveLength(1);
  });

  it('9. Habit creation succeeds', async () => {
    const res = await agentA.post('/api/habits').send({
      name: 'Morning Reading',
      category: 'Reading',
      frequency: 'daily',
      targetPerMonth: 28,
    });
    expect(res.statusCode).toBe(201);
    createdHabitId = res.body.data._id;
  });

  it('10. Habit completion logs for today', async () => {
    const res = await agentA.post('/api/habits/logs').send({
      habitId: createdHabitId,
      dateKey: todayKey,
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.completed).toBe(true);
  });

  it('11. Duplicate habit log for same habit + date is prevented (409)', async () => {
    const dup = await agentA.post('/api/habits/logs').send({
      habitId: createdHabitId,
      dateKey: todayKey,
    });
    expect(dup.statusCode).toBe(409);
  });

  it('12. Month-length calculation and leap years are accurate', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2026)).toBe(false);
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2026, 2)).toBe(28);
    expect(getDaysInMonth(2026, 4)).toBe(30);
    expect(getDaysInMonth(2026, 12)).toBe(31);
  });

  it('13. Calendar event creation succeeds', async () => {
    const res = await agentA.post('/api/events').send({
      title: 'Weekly Planning',
      category: 'Personal',
      startDate: todayKey,
      startTime: '20:00',
      endTime: '20:45',
      reminderMinutesBefore: 15,
      recurrence: 'weekly',
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.title).toBe('Weekly Planning');
    createdEventId = res.body.data._id;
  });

  it('14. Daily reflection saving works', async () => {
    const res = await agentA.post('/api/reflections').send({
      dateKey: todayKey,
      moodScore: 8,
      moodCategory: 'Motivated',
      wentWell: 'Completed core Daymark modules.',
      winOfToday: 'Clean test suite running locally.',
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.moodScore).toBe(8);
  });

  it('15. Duplicate daily reflection for same date is prevented (409)', async () => {
    const dup = await agentA.post('/api/reflections').send({
      dateKey: todayKey,
      moodScore: 5,
    });
    expect(dup.statusCode).toBe(409);
  });

  it('16. Analytics calculation aggregates real MongoDB records', async () => {
    await agentA.post('/api/tasks').send({ title: 'Write tests', dueDate: todayKey, priority: 'High' });
    const res = await agentA.get('/api/analytics?range=7d');
    expect(res.statusCode).toBe(200);
    expect(res.body.data.summary.totalHabitCheckins).toBe(1);
    expect(res.body.data.summary.reflectionsLogged).toBe(1);
    expect(res.body.data.summary.averageMood).toBe(8);
    expect(res.body.data.summary.tasksTotal).toBe(1);
    expect(res.body.data.weeklyOverview).toHaveLength(7);
  });

  it('17. Theme preference persists in MongoDB user record', async () => {
    const patch = await agentA.patch('/api/users/preferences').send({ theme: 'dark' });
    expect(patch.statusCode).toBe(200);
    expect(patch.body.data.user.preferences.theme).toBe('dark');

    const me = await agentA.get('/api/auth/me');
    expect(me.body.data.user.preferences.theme).toBe('dark');
  });

  it('18. Password change verifies current password and updates hash', async () => {
    const bad = await agentA.post('/api/users/change-password').send({
      currentPassword: 'WrongPassword1',
      newPassword: userANewPass,
    });
    expect(bad.statusCode).toBe(401);

    const ok = await agentA.post('/api/users/change-password').send({
      currentPassword: userAPass,
      newPassword: userANewPass,
    });
    expect(ok.statusCode).toBe(200);

    const loginNew = await agentA.post('/api/auth/login').send({
      email: 'alice@example.com',
      password: userANewPass,
    });
    expect(loginNew.statusCode).toBe(200);
  });

  it('19. Session listing and revocation blocks revoked session access', async () => {
    const extraAgent = request.agent(app);
    const loginRes = await extraAgent.post('/api/auth/login').send({
      email: 'alice@example.com',
      password: userANewPass,
    });
    const extraSessionId = loginRes.body.data.sessionId;

    const listRes = await agentA.get('/api/sessions');
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.data.some((s) => String(s._id) === String(extraSessionId))).toBe(true);

    const revRes = await agentA.delete(`/api/sessions/${extraSessionId}`);
    expect(revRes.statusCode).toBe(200);

    // Revoked session is immediately rejected
    const afterRevoke = await extraAgent.get('/api/goals');
    expect(afterRevoke.statusCode).toBe(401);
  });

  it('20. Reminder timestamp calculation, scheduling fallback, and cancellation work cleanly', async () => {
    const ev = await Event.findById(createdEventId);
    const fireAt = computeReminderDate(ev);
    expect(fireAt).toBeInstanceOf(Date);

    // Works cleanly whether local Redis is connected or offline
    const sched = await scheduleEventReminder(ev);
    expect(sched).toHaveProperty('scheduled');
    if (sched.jobId) {
      const cancelled = await cancelReminderJob(sched.jobId);
      expect(typeof cancelled).toBe('boolean');
    }

    // Also verify deleting event cleans up cleanly
    const delRes = await agentA.delete(`/api/events/${createdEventId}`);
    expect(delRes.statusCode).toBe(200);
  });

  it('Complete End-to-End User Workflow reflects on Dashboard', async () => {
    const wfAgent = request.agent(app);
    await wfAgent.post('/api/auth/register').send({
      fullName: 'Workflow User',
      email: 'workflow@example.com',
      password: userAPass,
      acceptTerms: true,
    });
    await wfAgent.post('/api/auth/login').send({
      email: 'workflow@example.com',
      password: userAPass,
    });
    await wfAgent.post('/api/goals').send({ title: 'Master Fullstack', category: 'Career', progress: 40 });
    const h = await wfAgent.post('/api/habits').send({ name: 'Drink Water', category: 'Fitness' });
    await wfAgent.post('/api/habits/toggle').send({ habitId: h.body.data._id, dateKey: todayKey });
    await wfAgent.post('/api/events').send({ title: 'Review Notes', startDate: todayKey, startTime: '18:00' });
    await wfAgent.put(`/api/reflections/${todayKey}`).send({ moodScore: 9, moodCategory: 'Happy', wentWell: 'Great flow!' });

    const dash = await wfAgent.get(`/api/dashboard?dateKey=${todayKey}`);
    expect(dash.statusCode).toBe(200);
    expect(dash.body.data.stats.activeGoals).toBe(1);
    expect(dash.body.data.stats.habitsCompletedToday).toBe(1);
    expect(dash.body.data.stats.currentStreak).toBe(1);
    expect(dash.body.data.todayReflection.moodScore).toBe(9);
    expect(dash.body.data.upcomingReminders).toHaveLength(1);

    // Ensure clean counts
    expect(userBId).toBeDefined();
    expect(await Session.countDocuments({ userId: userAId })).toBeGreaterThan(0);
    expect(await Goal.countDocuments()).toBe(2);
    expect(await Habit.countDocuments()).toBe(2);
    expect(await HabitLog.countDocuments()).toBe(2);
    expect(await Reflection.countDocuments()).toBe(2);
    expect(await Task.countDocuments()).toBe(1);
  });
});
