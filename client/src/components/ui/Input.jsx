import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

const baseFieldClass =
  'w-full rounded-md border border-border bg-card px-3 text-sm text-text placeholder:text-text-muted transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:opacity-60 disabled:cursor-not-allowed';

export const Input = forwardRef(function Input(
  { label, error, hint, className, id, rightElement, leftIcon: LeftIcon, ...props },
  ref
) {
  const fieldId = id || props.name;
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-xs font-medium text-text-secondary">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {LeftIcon && (
          <LeftIcon className="pointer-events-none absolute left-3 h-4 w-4 text-text-muted" />
        )}
        <input
          ref={ref}
          id={fieldId}
          className={cn(
            baseFieldClass,
            'h-9',
            LeftIcon && 'pl-9',
            rightElement && 'pr-9',
            error && 'border-status-danger focus:border-status-danger focus:ring-status-danger/20',
            className
          )}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-2 flex items-center">{rightElement}</div>
        )}
      </div>
      {error ? (
        <p className="text-xs text-status-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-text-muted">{hint}</p>
      ) : null}
    </div>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, className, id, rows = 4, ...props },
  ref
) {
  const fieldId = id || props.name;
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-xs font-medium text-text-secondary">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        className={cn(
          baseFieldClass,
          'py-2.5 resize-y leading-relaxed',
          error && 'border-status-danger focus:border-status-danger focus:ring-status-danger/20',
          className
        )}
        {...props}
      />
      {error ? (
        <p className="text-xs text-status-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-text-muted">{hint}</p>
      ) : null}
    </div>
  );
});

export const Select = forwardRef(function Select(
  { label, error, hint, className, id, children, ...props },
  ref
) {
  const fieldId = id || props.name;
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-xs font-medium text-text-secondary">
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={fieldId}
        className={cn(
          baseFieldClass,
          'h-9 pr-8',
          error && 'border-status-danger focus:border-status-danger focus:ring-status-danger/20',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p className="text-xs text-status-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-text-muted">{hint}</p>
      ) : null}
    </div>
  );
});
