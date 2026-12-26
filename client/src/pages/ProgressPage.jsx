import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, ProgressBar } from '../components/ui';
import { useTheme } from '../context/ThemeContext';
import api from '../lib/api';
import { cn } from '../lib/utils';

const RANGES = [
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: '90d', label: 'Last 3 months' },
  { key: 'custom', label: 'Custom' },
];

export function ProgressPage() {
  const { isDark } = useTheme();
  const [range, setRange] = useState('30d');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const primaryColor = isDark ? '#7899CE' : '#6387C5';
  const gridColor = isDark ? '#2A3B54' : '#E1E8F0';
  const textColor = isDark ? '#A8B6CB' : '#718096';
  const tooltipStyle = {
    backgroundColor: isDark ? '#182438' : '#FFFFFF',
    borderColor: gridColor,
    borderRadius: 8,
    fontSize: 12,
    color: isDark ? '#EDF3FC' : '#243247',
  };

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ range });
      if (range === 'custom' && startDate && endDate) {
        params.set('startDate', startDate);
        params.set('endDate', endDate);
      }
      const res = await api.get(`/analytics?${params.toString()}`);
      setData(res.data.data);
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const summary = data?.summary || {
    tasksCompleted: 0,
    tasksTotal: 0,
    taskCompletionRate: 0,
    habitConsistency: 0,
    totalHabitCheckins: 0,
    averageMood: null,
    reflectionsLogged: 0,
    averageGoalProgress: 0,
  };

  return (
    <div className="space-y-5">
      {/* Range filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRange(r.key)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                range === r.key
                  ? 'bg-primary-soft text-primary'
                  : 'border border-border bg-card text-text-secondary hover:bg-surface hover:text-text'
              )}
            >
              {r.label}
            </button>
          ))}
        </div>

        {range === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-8 rounded-md border border-border bg-card px-2 text-xs text-text"
            />
            <span className="text-xs text-text-muted">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-8 rounded-md border border-border bg-card px-2 text-xs text-text"
            />
          </div>
        )}
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-text-secondary">Calculating analytics...</p>
      ) : (
        <>
          {/* Compact real summary metrics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs text-text-secondary">Tasks Completed</p>
              <p className="mt-1 text-xl font-semibold text-text tabular-nums">
                {summary.tasksCompleted} / {summary.tasksTotal}
              </p>
              <p className="text-[11px] text-text-muted">{summary.taskCompletionRate}% completion</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-text-secondary">Habit Consistency</p>
              <p className="mt-1 text-xl font-semibold text-text tabular-nums">
                {summary.habitConsistency}%
              </p>
              <p className="text-[11px] text-text-muted">{summary.totalHabitCheckins} check-ins</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-text-secondary">Average Mood</p>
              <p className="mt-1 text-xl font-semibold text-text tabular-nums">
                {summary.averageMood !== null ? `${summary.averageMood} / 10` : '—'}
              </p>
              <p className="text-[11px] text-text-muted">{summary.reflectionsLogged} reflections</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-text-secondary">Average Goal Progress</p>
              <p className="mt-1 text-xl font-semibold text-text tabular-nums">
                {summary.averageGoalProgress}%
              </p>
              <p className="text-[11px] text-text-muted">{(data?.goals || []).length} active/completed</p>
            </Card>
          </div>

          {/* Simple bar & line charts */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card className="p-5 space-y-3">
              <div>
                <h3 className="text-[15px] font-semibold text-text">Tasks Completed per Day</h3>
                <p className="text-xs text-text-secondary">Calculated from your recorded tasks</p>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.weeklyOverview || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: textColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: textColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="tasksCompleted" name="Completed" fill={primaryColor} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 space-y-3">
              <div>
                <h3 className="text-[15px] font-semibold text-text">Daily Habit Completion (%)</h3>
                <p className="text-xs text-text-secondary">Percentage of active habits checked off</p>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data?.dailySeries || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: textColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: textColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line
                      type="monotone"
                      dataKey="habitRate"
                      name="Habit %"
                      stroke={primaryColor}
                      strokeWidth={2}
                      dot={{ r: 2.5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 space-y-3">
              <div>
                <h3 className="text-[15px] font-semibold text-text">Mood Trend</h3>
                <p className="text-xs text-text-secondary">Scores recorded in Daily Reflections (1–10)</p>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={(data?.dailySeries || []).filter((d) => d.moodScore !== null)}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: textColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[1, 10]} tick={{ fill: textColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line
                      type="monotone"
                      dataKey="moodScore"
                      name="Mood"
                      stroke={primaryColor}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <div>
                <h3 className="text-[15px] font-semibold text-text">Goal Progress Overview</h3>
                <p className="text-xs text-text-secondary">Active and completed goals</p>
              </div>
              {(data?.goals || []).length === 0 ? (
                <p className="text-xs text-text-muted py-6">No goals recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {data.goals.map((g) => (
                    <div key={g._id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-text truncate">{g.title}</span>
                        <span className="text-text-secondary tabular-nums">{g.progress}%</span>
                      </div>
                      <ProgressBar value={g.progress} />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Minimal activity heatmap */}
          <Card className="p-5 space-y-3">
            <div>
              <h3 className="text-[15px] font-semibold text-text">Activity Heatmap</h3>
              <p className="text-xs text-text-secondary">
                Combined daily tasks, habit check-ins, and reflections
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(data?.heatmap || []).map((cell) => {
                const intensity =
                  cell.count === 0
                    ? 'bg-surface'
                    : cell.count <= 2
                      ? 'bg-accent/55'
                      : cell.count <= 4
                        ? 'bg-primary/70'
                        : 'bg-primary';
                return (
                  <div
                    key={cell.dateKey}
                    title={`${cell.dateKey}: ${cell.count} activities`}
                    className={cn('h-4 w-4 rounded-[3px] border border-border/40', intensity)}
                  />
                );
              })}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
