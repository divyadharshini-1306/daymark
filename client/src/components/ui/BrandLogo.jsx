import { cn } from '../../lib/utils';

/**
 * Minimal Daymark sparkle-star geometric mark + Inter Semibold wordmark.
 */
export function BrandLogo({ collapsed = false, className }) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary border border-accent/40">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
        </svg>
      </span>
      {!collapsed && (
        <span className="text-[16px] font-semibold tracking-tight text-text">
          Daymark
        </span>
      )}
    </div>
  );
}
