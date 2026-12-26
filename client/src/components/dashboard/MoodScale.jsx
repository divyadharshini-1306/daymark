import { cn } from '../../lib/utils';

const SCALE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/**
 * Interactive 1–10 mood selector matching the Daymark reference dashboard.
 */
export function MoodScale({ value = 7, onChange, label = 'How am I feeling today?' }) {
  return (
    <div className="space-y-3">
      {label && <p className="text-xs font-medium text-text-secondary">{label}</p>}

      <div className="relative flex items-center justify-between pt-1 pb-1">
        {/* Hairline connecting track */}
        <div
          aria-hidden="true"
          className="absolute inset-x-3 top-1/2 -translate-y-[9px] h-[1px] bg-border-strong"
        />

        {SCALE.map((num) => {
          const active = num === value;
          return (
            <button
              key={num}
              type="button"
              onClick={() => onChange?.(num)}
              aria-label={`Mood score ${num} out of 10`}
              aria-pressed={active}
              className="relative z-10 flex flex-col items-center gap-1.5 group focus:outline-none"
            >
              <span
                className={cn(
                  'flex items-center justify-center rounded-full border transition-all tabular-nums',
                  active
                    ? 'h-6 w-6 border-primary bg-primary text-[11px] font-semibold text-white shadow-subtle'
                    : 'h-3.5 w-3.5 my-[5px] border-border-strong bg-card group-hover:border-primary group-hover:bg-primary-soft'
                )}
              >
                {active ? num : null}
              </span>
              <span
                className={cn(
                  'text-[10px] tabular-nums',
                  active ? 'font-semibold text-primary' : 'text-text-muted'
                )}
              >
                {num}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
