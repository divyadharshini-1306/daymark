import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  PenLine,
  Plus,
  SlidersHorizontal,
  Target,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, ProgressBar, ProgressRing } from '../components/ui';
import { MiniCalendarCard } from '../components/dashboard/MiniCalendarCard';
import { HabitTrackerTable } from '../components/dashboard/HabitTrackerTable';
import { MoodScale } from '../components/dashboard/MoodScale';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { getMonthName, toDateKey } from '../lib/dateUtils';
import { cn } from '../lib/utils';
import flowerLight from '../assets/daymark-flower-light.jpg';
import flowerDark from '../assets/daymark-flower-dark.jpg';

const PRIORITY_VARIANT = {
  High: 'danger',
  Medium: 'warning',
  Low: 'neutral',
};

const DEFAULT_SECTIONS = {
  banner: true,
  stats: true,
  priorities: true,
  calendar: true,
  goals: true,
  habits: true,
  reflection: true,
  reminders: true,
};

const DEFAULT_ORDER = ['banner', 'stats', 'middle', 'bottom', 'reminders'];

const DEFAULT_STAT_PREFS = {
  tasksCompleted: true,
  activeGoals: true,
  currentStreak: true,
  dailyCompletion: true,
};

const ORDER_LABELS = {
  banner: 'Welcome Banner',
  stats: 'Overview Stats',
  middle: 'Priorities, Calendar & Goals',
  bottom: 'Habits & Daily Reflection',
  reminders: 'Upcoming Reminders',
};

export function DashboardPage() {
  const { isDark } = useTheme();
  const { user, setUser } = useAuth();
  const today = useMemo(() => new Date(), []);
  const todayKey = toDateKey(today);

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick task form
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskTime, setNewTaskTime] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState('Medium');

  // Habit month selector
  const [habitYear, setHabitYear] = useState(today.getFullYear());
  const [habitMonth, setHabitMonth] = useState(today.getMonth() + 1);
  const [habitBoard, setHabitBoard] = useState({ habits: [], logs: {} });

  // Quick reflection
  const [moodScore, setMoodScore] = useState(7);
  const [quickThought, setQuickThought] = useState('');
  const [savingReflection, setSavingReflection] = useState(false);
  const [reflectionSavedNote, setReflectionSavedNote] = useState('');

  // Customization preferences synced with user.preferences
  const [showCustomize, setShowCustomize] = useState(false);
  const sections = { ...DEFAULT_SECTIONS, ...(user?.preferences?.dashboardSections || {}) };
  const sectionOrder = user?.preferences?.dashboardOrder?.length
    ? user.preferences.dashboardOrder
    : DEFAULT_ORDER;
  const statPrefs = { ...DEFAULT_STAT_PREFS, ...(user?.preferences?.dashboardStats || {}) };

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const res = await api.get(`/dashboard?dateKey=${todayKey}`);
      const data = res.data.data;
      setDashboard(data);
      if (data.todayReflection) {
        setMoodScore(data.todayReflection.moodScore || 7);
        setQuickThought(data.todayReflection.wentWell || '');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [todayKey]);

  const loadHabitBoard = useCallback(async () => {
    try {
      const res = await api.get(`/habits/month?year=${habitYear}&month=${habitMonth}`);
      setHabitBoard({
        habits: (res.data.data.habits || []).slice(0, 6),
        logs: res.data.data.logs || {},
      });
    } catch {
      // Ignore secondary error
    }
  }, [habitYear, habitMonth]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    loadHabitBoard();
  }, [loadHabitBoard]);

  const persistPreferences = async (patch) => {
    try {
      const res = await api.patch('/users/preferences', patch);
      setUser(res.data.data.user);
    } catch {
      // Ignore
    }
  };

  const toggleSection = (key) => {
    persistPreferences({
      dashboardSections: { ...sections, [key]: !sections[key] },
    });
  };

  const toggleStat = (key) => {
    persistPreferences({
      dashboardStats: { ...statPrefs, [key]: !statPrefs[key] },
    });
  };

  const moveBlock = (key, direction) => {
    const list = [...sectionOrder];
    const idx = list.indexOf(key);
    const swapIdx = idx + direction;
    if (idx === -1 || swapIdx < 0 || swapIdx >= list.length) return;
    [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
    persistPreferences({ dashboardOrder: list });
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    try {
      await api.post('/tasks', {
        title,
        dueDate: todayKey,
        dueTime: newTaskTime.trim(),
        priority: newTaskPriority,
      });
      setNewTaskTitle('');
      setNewTaskTime('');
      setShowAddTask(false);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleTask = async (task) => {
    try {
      await api.patch(`/tasks/${task._id}`, { completed: !task.completed });
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      await api.delete(`/tasks/${id}`);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleHabit = async (habitId, dateKey) => {
    try {
      await api.post('/habits/toggle', { habitId, dateKey });
      await Promise.all([loadHabitBoard(), loadDashboard()]);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveQuickReflection = async () => {
    setSavingReflection(true);
    setReflectionSavedNote('');
    try {
      await api.put(`/reflections/${todayKey}`, {
        moodScore,
        moodCategory: dashboard?.todayReflection?.moodCategory || 'Calm',
        wentWell: quickThought,
      });
      setReflectionSavedNote('Saved');
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingReflection(false);
    }
  };

  const shiftHabitMonth = (delta) => {
    let m = habitMonth + delta;
    let y = habitYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setHabitMonth(m);
    setHabitYear(y);
  };

  const stats = dashboard?.stats || {
    tasksCompleted: 0,
    tasksTotal: 0,
    activeGoals: 0,
    currentStreak: 0,
    dailyCompletion: 0,
  };
  const todayTasks = dashboard?.todayTasks || [];
  const activeGoals = dashboard?.activeGoals || [];
  const upcomingReminders = dashboard?.upcomingReminders || [];
  const eventDates = dashboard?.eventDates || [];

  const renderBlock = (blockKey) => {
    if (blockKey === 'banner' && sections.banner) {
      return (
        <section
          key="banner"
          className="relative overflow-hidden rounded-lg border border-border bg-surface"
        >
          <img
            src={isDark ? flowerDark : flowerLight}
            alt="Delicate pastel blue lily artwork"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-95"
          />
          <div
            className={cn(
              'relative z-10 max-w-2xl px-6 py-6 md:px-7 md:py-7',
              isDark
                ? 'bg-gradient-to-r from-[#182438] via-[#182438]/90 to-transparent'
                : 'bg-gradient-to-r from-[#EAF1FA] via-[#EAF1FA]/90 to-transparent'
            )}
          >
            <p className="text-[15px] md:text-[16px] font-medium leading-relaxed text-text">
              &ldquo;Talent is a pursued interest. Anything that you&rsquo;re willing to
              practice, you can do.&rdquo;
            </p>
            <p className="mt-2 text-xs text-text-secondary">— Bob Ross</p>
          </div>
        </section>
      );
    }

    if (blockKey === 'stats' && sections.stats) {
      const visibleStats = [
        statPrefs.tasksCompleted && {
          key: 'tasksCompleted',
          icon: CheckCircle2,
          value: `${stats.tasksCompleted} / ${stats.tasksTotal}`,
          label: 'Tasks Completed',
        },
        statPrefs.activeGoals && {
          key: 'activeGoals',
          icon: Target,
          value: String(stats.activeGoals),
          label: 'Active Goals',
        },
        statPrefs.currentStreak && {
          key: 'currentStreak',
          icon: Flame,
          value: `${stats.currentStreak} ${stats.currentStreak === 1 ? 'day' : 'days'}`,
          label: 'Current Streak',
        },
        statPrefs.dailyCompletion && {
          key: 'dailyCompletion',
          ring: true,
          value: `${stats.dailyCompletion}%`,
          label: 'Daily Completion',
        },
      ].filter(Boolean);

      if (visibleStats.length === 0) return null;

      return (
        <section
          key="stats"
          aria-label="Overview statistics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {visibleStats.map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.key} className="flex items-center gap-3.5 px-5 py-4">
                {s.ring ? (
                  <ProgressRing value={stats.dailyCompletion} />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-primary">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                )}
                <div>
                  <p className="text-lg font-semibold leading-tight text-text tabular-nums">
                    {s.value}
                  </p>
                  <p className="text-xs text-text-secondary">{s.label}</p>
                </div>
              </Card>
            );
          })}
        </section>
      );
    }

    if (blockKey === 'middle' && (sections.priorities || sections.calendar || sections.goals)) {
      return (
        <section key="middle" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {sections.priorities && (
            <Card className="flex flex-col p-5 lg:col-span-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[15px] font-semibold tracking-tight text-text">
                  Today&rsquo;s Priorities
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddTask((v) => !v)}
                  aria-label="Add task"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface text-text-secondary transition-colors hover:border-accent hover:text-primary"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {showAddTask && (
                <form onSubmit={handleAddTask} className="mb-3 space-y-2 rounded-md border border-border bg-bg p-2.5">
                  <input
                    autoFocus
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Task title..."
                    className="h-8 w-full rounded-md border border-border bg-card px-2.5 text-xs text-text placeholder:text-text-muted focus:border-accent focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={newTaskTime}
                      onChange={(e) => setNewTaskTime(e.target.value)}
                      className="h-7 flex-1 rounded-md border border-border bg-card px-2 text-xs text-text"
                    />
                    <select
                      value={newTaskPriority}
                      onChange={(e) => setNewTaskPriority(e.target.value)}
                      className="h-7 rounded-md border border-border bg-card px-2 text-xs text-text"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                    <Button type="submit" size="sm">
                      Add
                    </Button>
                  </div>
                </form>
              )}

              {todayTasks.length === 0 ? (
                <p className="py-6 text-center text-xs text-text-muted">
                  No priorities added for today. Click + to add one.
                </p>
              ) : (
                <ul className="divide-y divide-border/70">
                  {todayTasks.map((task) => (
                    <li
                      key={task._id}
                      className="group flex items-center justify-between gap-2.5 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleTask(task)}
                        className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors',
                            task.completed
                              ? 'border-primary bg-primary text-white'
                              : 'border-border-strong bg-transparent group-hover:border-primary'
                          )}
                        >
                          {task.completed && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={cn(
                              'truncate text-[13px] transition-colors',
                              task.completed
                                ? 'line-through text-text-muted'
                                : 'text-text font-medium'
                            )}
                          >
                            {task.title}
                          </p>
                          {task.dueTime && (
                            <p className="text-[11px] text-text-muted">{task.dueTime}</p>
                          )}
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge variant={PRIORITY_VARIANT[task.priority] || 'neutral'}>
                          {task.priority}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task._id)}
                          aria-label={`Delete ${task.title}`}
                          className="rounded p-1 text-text-muted opacity-0 transition-opacity hover:bg-surface hover:text-status-danger group-hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}

          {sections.calendar && (
            <div className="lg:col-span-4">
              <MiniCalendarCard eventDates={eventDates} />
            </div>
          )}

          {sections.goals && (
            <Card className="flex flex-col p-5 lg:col-span-4">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[15px] font-semibold tracking-tight text-text">
                  Goal Progress
                </h3>
                <Link
                  to="/goals"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  View All
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              {activeGoals.length === 0 ? (
                <div className="py-6 text-center space-y-2">
                  <p className="text-xs text-text-muted">No active goals yet.</p>
                  <Link to="/goals" className="text-xs font-medium text-primary hover:underline">
                    Create your first goal →
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeGoals.map((goal) => (
                    <div key={goal._id} className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface text-primary mt-0.5">
                        <Target className="h-4 w-4" strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-[13px] font-medium text-text">
                            {goal.title}
                          </p>
                          <span className="text-xs font-medium text-text-secondary tabular-nums">
                            {goal.progress}%
                          </span>
                        </div>
                        <ProgressBar value={goal.progress} height="h-1.5" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </section>
      );
    }

    if (blockKey === 'bottom' && (sections.habits || sections.reflection)) {
      return (
        <section key="bottom" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {sections.habits && (
            <Card className="overflow-hidden lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4 pb-3">
                <div className="flex items-center gap-3">
                  <h3 className="text-[15px] font-semibold tracking-tight text-text">
                    Monthly Habit Tracker
                  </h3>
                  <Link to="/habits" className="text-xs font-medium text-primary hover:underline">
                    Full view
                  </Link>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => shiftHabitMonth(-1)}
                    aria-label="Previous habit month"
                    className="flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:bg-surface hover:text-text"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="min-w-[110px] text-center text-xs font-medium text-text-secondary">
                    {getMonthName(habitMonth)} {habitYear}
                  </span>
                  <button
                    type="button"
                    onClick={() => shiftHabitMonth(1)}
                    aria-label="Next habit month"
                    className="flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:bg-surface hover:text-text"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {habitBoard.habits.length === 0 ? (
                <div className="px-5 pb-5">
                  <EmptyState
                    icon={BookOpen}
                    title="No habits tracked yet"
                    description="Add daily habits in the Habit Tracker to monitor your monthly streaks here."
                    action={
                      <Link to="/habits">
                        <Button size="sm">Add Habit</Button>
                      </Link>
                    }
                  />
                </div>
              ) : (
                <HabitTrackerTable
                  habits={habitBoard.habits.map((h) => ({ ...h, id: h._id }))}
                  year={habitYear}
                  month={habitMonth}
                  logs={habitBoard.logs}
                  onToggle={handleToggleHabit}
                  compact
                />
              )}
            </Card>
          )}

          {sections.reflection && (
            <Card className="flex flex-col p-5 lg:col-span-4">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[15px] font-semibold tracking-tight text-text">
                  Daily Reflection
                </h3>
                <Link
                  to="/reflection"
                  aria-label="Open full daily reflection"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface text-text-secondary transition-colors hover:border-accent hover:text-primary"
                >
                  <PenLine className="h-3.5 w-3.5" />
                </Link>
              </div>

              <MoodScale value={moodScore} onChange={setMoodScore} />

              <div className="mt-4 flex-1">
                <textarea
                  value={quickThought}
                  onChange={(e) => setQuickThought(e.target.value)}
                  rows={4}
                  placeholder="Write your thoughts for today..."
                  className="w-full resize-none rounded-md border border-border bg-bg px-3 py-2.5 text-sm leading-relaxed text-text placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleSaveQuickReflection}
                    loading={savingReflection}
                  >
                    Save
                  </Button>
                  {reflectionSavedNote && (
                    <span className="text-[11px] text-status-success">{reflectionSavedNote}</span>
                  )}
                </div>
                <Link to="/reflection" className="text-xs font-medium text-primary hover:underline">
                  Full journal →
                </Link>
              </div>
            </Card>
          )}
        </section>
      );
    }

    if (blockKey === 'reminders' && sections.reminders) {
      return (
        <Card key="reminders" className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-primary" strokeWidth={1.75} />
              <h3 className="text-[15px] font-semibold tracking-tight text-text">
                Upcoming Reminders
              </h3>
            </div>
            <Link to="/calendar" className="text-xs font-medium text-primary hover:underline">
              Open Calendar →
            </Link>
          </div>
          {upcomingReminders.length === 0 ? (
            <p className="text-xs text-text-muted py-2">
              No upcoming events scheduled. Add reminders in your Calendar.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {upcomingReminders.slice(0, 3).map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-3 rounded-md border border-border bg-bg px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-text">{item.title}</p>
                    <p className="text-[11px] text-text-secondary mt-0.5">
                      {item.startDate}
                      {item.startTime ? ` · ${item.startTime}` : ''}
                    </p>
                  </div>
                  <Badge variant="primary">{item.category}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      );
    }

    return null;
  };

  if (loading) {
    return <p className="py-10 text-center text-sm text-text-secondary">Loading dashboard...</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-text-muted">
          {dashboard?.cacheHit ? 'Cached via Redis' : 'Synced with MongoDB'}
        </div>
        <div className="relative">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowCustomize((prev) => !prev)}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Customize
          </Button>

          {showCustomize && (
            <div className="absolute right-0 z-20 mt-2 w-72 rounded-lg border border-border bg-card p-3.5 shadow-popover space-y-3">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-text">Visible Sections</p>
                <div className="space-y-1">
                  {[
                    ['banner', 'Welcome Banner'],
                    ['stats', 'Overview Stats'],
                    ['priorities', "Today's Priorities"],
                    ['calendar', 'Mini Calendar'],
                    ['goals', 'Goal Progress'],
                    ['habits', 'Monthly Habit Tracker'],
                    ['reflection', 'Daily Reflection'],
                    ['reminders', 'Upcoming Reminders'],
                  ].map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center justify-between rounded px-2 py-1 text-xs text-text-secondary hover:bg-surface hover:text-text"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={sections[key]}
                        onChange={() => toggleSection(key)}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="border-t border-border pt-2.5">
                <p className="mb-1.5 text-xs font-semibold text-text">Overview Stats</p>
                <div className="grid grid-cols-2 gap-1">
                  {[
                    ['tasksCompleted', 'Tasks'],
                    ['activeGoals', 'Goals'],
                    ['currentStreak', 'Streak'],
                    ['dailyCompletion', 'Daily %'],
                  ].map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-1 text-xs text-text-secondary hover:bg-surface"
                    >
                      <input
                        type="checkbox"
                        checked={statPrefs[key]}
                        onChange={() => toggleStat(key)}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="border-t border-border pt-2.5">
                <p className="mb-1.5 text-xs font-semibold text-text">Reorder Rows</p>
                <div className="space-y-1">
                  {sectionOrder.map((key, idx) => (
                    <div
                      key={key}
                      className="flex items-center justify-between rounded border border-border/70 bg-bg px-2 py-1 text-[11px]"
                    >
                      <span className="truncate text-text-secondary">
                        {ORDER_LABELS[key] || key}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveBlock(key, -1)}
                          aria-label={`Move ${ORDER_LABELS[key]} up`}
                          className="p-0.5 text-text-muted hover:text-text disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sectionOrder.length - 1}
                          onClick={() => moveBlock(key, 1)}
                          aria-label={`Move ${ORDER_LABELS[key]} down`}
                          className="p-0.5 text-text-muted hover:text-text disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-status-danger/30 bg-status-danger-soft px-3.5 py-2 text-xs text-status-danger">
          {error}
        </div>
      )}

      {sectionOrder.map((key) => renderBlock(key))}
    </div>
  );
}
