import { Check } from 'lucide-react';
import { formatDateKey, getMonthDayNumbers, isFutureDateKey } from '../../lib/dateUtils';
import { cn } from '../../lib/utils';

/**
 * Reusable interactive Monthly Habit Tracker table.
 * - Sticky first column (Habit)
 * - Auto-adjusts columns for February, leap years, 30-day & 31-day months
 * - Filled pastel-blue circle for completed, subtle outline for incomplete
 * - Prevents toggling future dates
 */
export function HabitTrackerTable({
  habits = [],
  year,
  month,
  logs = {},
  onToggle,
  compact = false,
  showStats = false,
}) {
  const days = getMonthDayNumbers(year, month);
  const today = new Date();
  const todayDay =
    today.getFullYear() === year && today.getMonth() + 1 === month
      ? today.getDate()
      : null;

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-border bg-surface/70">
            <th
              className={cn(
                'sticky left-0 z-10 bg-surface px-4 py-2.5 text-xs font-medium text-text-secondary border-r border-border/60',
                compact ? 'min-w-[170px]' : 'min-w-[200px]'
              )}
            >
              Habit
            </th>
            {days.map((day) => {
              const isTodayCol = day === todayDay;
              return (
                <th
                  key={day}
                  className={cn(
                    'px-1 py-2.5 text-center text-[11px] font-medium tabular-nums min-w-[30px]',
                    isTodayCol ? 'text-primary font-semibold bg-primary-soft/60' : 'text-text-secondary'
                  )}
                >
                  {day}
                </th>
              );
            })}
            {showStats && (
              <th className="px-3 py-2.5 text-right text-xs font-medium text-text-secondary whitespace-nowrap border-l border-border/60">
                Rate
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">
          {habits.map((habit) => {
            const Icon = habit.icon;
            const elapsedDays = days.filter(
              (d) => !isFutureDateKey(formatDateKey(year, month, d), today)
            ).length;
            const completedCount = days.reduce((acc, d) => {
              const key = `${habit.id}:${formatDateKey(year, month, d)}`;
              return acc + (logs[key] ? 1 : 0);
            }, 0);
            const rate = elapsedDays > 0 ? Math.round((completedCount / elapsedDays) * 100) : 0;

            return (
              <tr key={habit.id} className="group hover:bg-surface/35 transition-colors">
                <td className="sticky left-0 z-10 bg-card group-hover:bg-surface/50 px-4 py-2.5 border-r border-border/60 transition-colors">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {Icon && (
                      <Icon className="h-3.5 w-3.5 text-primary shrink-0" strokeWidth={1.75} />
                    )}
                    <span className="truncate text-[13px] font-medium text-text">
                      {habit.name}
                    </span>
                  </div>
                </td>

                {days.map((day) => {
                  const dateKey = formatDateKey(year, month, day);
                  const isFuture = isFutureDateKey(dateKey, today);
                  const isDone = Boolean(logs[`${habit.id}:${dateKey}`]);
                  const isTodayCol = day === todayDay;

                  return (
                    <td
                      key={day}
                      className={cn(
                        'px-1 py-2 text-center',
                        isTodayCol && 'bg-primary-soft/35'
                      )}
                    >
                      <button
                        type="button"
                        disabled={isFuture}
                        onClick={() => onToggle?.(habit.id, dateKey)}
                        aria-label={`${habit.name} on ${dateKey}: ${isDone ? 'completed' : 'incomplete'}`}
                        aria-pressed={isDone}
                        title={isFuture ? 'Cannot mark future dates' : `${habit.name} · ${dateKey}`}
                        className={cn(
                          'mx-auto flex h-[18px] w-[18px] items-center justify-center rounded-full transition-colors',
                          isDone && 'bg-primary text-white border border-primary hover:bg-primary-hover',
                          !isDone && !isFuture && 'border border-border-strong bg-transparent hover:border-primary hover:bg-primary-soft/60',
                          !isDone && isFuture && 'border border-border/60 opacity-40 cursor-not-allowed'
                        )}
                      >
                        {isDone && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                      </button>
                    </td>
                  );
                })}

                {showStats && (
                  <td className="px-3 py-2.5 text-right text-xs font-medium text-text-secondary tabular-nums whitespace-nowrap border-l border-border/60">
                    {rate}%
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
