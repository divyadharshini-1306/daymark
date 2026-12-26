import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Card } from '../ui';
import { formatDateKey, getDaysInMonth, getMonthName, toDateKey } from '../../lib/dateUtils';
import { cn } from '../../lib/utils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function MiniCalendarCard({ eventDates = [] }) {
  const today = useMemo(() => new Date(), []);
  const todayKey = toDateKey(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth() + 1); // 1-12
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const eventDateSet = useMemo(() => new Set(eventDates), [eventDates]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth - 1, 1).getDay();
    const daysInCurrent = getDaysInMonth(viewYear, viewMonth);

    const prevMonth = viewMonth === 1 ? 12 : viewMonth - 1;
    const prevYear = viewMonth === 1 ? viewYear - 1 : viewYear;
    const daysInPrev = getDaysInMonth(prevYear, prevMonth);

    const cells = [];

    // Leading days from previous month
    for (let i = firstWeekday - 1; i >= 0; i--) {
      const day = daysInPrev - i;
      cells.push({
        day,
        dateKey: formatDateKey(prevYear, prevMonth, day),
        inMonth: false,
      });
    }

    // Current month days
    for (let day = 1; day <= daysInCurrent; day++) {
      cells.push({
        day,
        dateKey: formatDateKey(viewYear, viewMonth, day),
        inMonth: true,
      });
    }

    // Trailing days to complete 6 rows (or 5 full rows)
    const remainder = cells.length % 7;
    if (remainder !== 0) {
      const nextMonth = viewMonth === 12 ? 1 : viewMonth + 1;
      const nextYear = viewMonth === 12 ? viewYear + 1 : viewYear;
      const needed = 7 - remainder;
      for (let day = 1; day <= needed; day++) {
        cells.push({
          day,
          dateKey: formatDateKey(nextYear, nextMonth, day),
          inMonth: false,
        });
      }
    }

    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <Card className="p-5 flex flex-col">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[15px] font-semibold tracking-tight text-text">
          {getMonthName(viewMonth)} {viewYear}
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Previous month"
            className="flex h-7 w-7 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface hover:text-text"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Next month"
            className="flex h-7 w-7 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface hover:text-text"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAYS.map((day) => (
          <div key={day} className="pb-1.5 text-[11px] font-medium text-text-muted">
            {day}
          </div>
        ))}

        {calendarCells.map((cell) => {
          const isToday = cell.dateKey === todayKey;
          const isSelected = cell.dateKey === selectedKey && !isToday;
          const hasEvent = eventDateSet.has(cell.dateKey);

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => setSelectedKey(cell.dateKey)}
              className={cn(
                'relative mx-auto flex h-8 w-8 flex-col items-center justify-center rounded-md text-xs transition-colors tabular-nums',
                !cell.inMonth && 'text-text-muted/50',
                cell.inMonth && !isToday && 'text-text hover:bg-surface',
                isToday && 'bg-primary text-white font-semibold hover:bg-primary-hover',
                isSelected && 'bg-primary-soft text-primary font-medium'
              )}
            >
              <span>{cell.day}</span>
              {hasEvent && (
                <span
                  className={cn(
                    'absolute bottom-1 h-1 w-1 rounded-full',
                    isToday ? 'bg-white' : 'bg-primary'
                  )}
                />
              )}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
