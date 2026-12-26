import { cn } from '../../lib/utils';

const VARIANTS = {
  neutral: 'bg-surface text-text-secondary border-border',
  primary: 'bg-primary-soft text-primary border-accent/40',
  success: 'bg-status-success-soft text-status-success border-transparent',
  warning: 'bg-status-warning-soft text-status-warning border-transparent',
  danger: 'bg-status-danger-soft text-status-danger border-transparent',
};

export function Badge({ className, variant = 'neutral', children, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        VARIANTS[variant] || VARIANTS.neutral,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
