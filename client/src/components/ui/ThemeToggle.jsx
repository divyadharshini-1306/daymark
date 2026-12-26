import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/utils';

/**
 * Compact dual-icon theme switch pill matching the Daymark reference dashboard.
 */
export function ThemeToggle({ className, onChange }) {
  const { isDark, setTheme } = useTheme();

  const handleSelect = (next) => {
    setTheme(next);
    if (onChange) onChange(next);
  };

  return (
    <div
      role="group"
      aria-label="Theme switcher"
      className={cn(
        'inline-flex items-center rounded-full border border-border bg-surface p-0.5',
        className
      )}
    >
      <button
        type="button"
        onClick={() => handleSelect('light')}
        aria-label="Switch to light theme"
        aria-pressed={!isDark}
        className={cn(
          'flex h-6 w-6 items-center justify-center rounded-full transition-colors',
          !isDark
            ? 'bg-card text-primary shadow-subtle'
            : 'text-text-muted hover:text-text'
        )}
      >
        <Sun className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => handleSelect('dark')}
        aria-label="Switch to dark theme"
        aria-pressed={isDark}
        className={cn(
          'flex h-6 w-6 items-center justify-center rounded-full transition-colors',
          isDark
            ? 'bg-primary text-white shadow-subtle'
            : 'text-text-muted hover:text-text'
        )}
      >
        <Moon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
