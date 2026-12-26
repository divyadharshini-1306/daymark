import { Link } from 'react-router-dom';
import { BrandLogo, ThemeToggle } from '../ui';
import { useTheme } from '../../context/ThemeContext';
import flowerLight from '../../assets/daymark-flower-light.jpg';
import flowerDark from '../../assets/daymark-flower-dark.jpg';

export function AuthLayout({ title, subtitle, children, footer }) {
  const { isDark } = useTheme();

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col lg:flex-row">
      {/* Subtle branded artwork panel (only shown on Auth pages + Dashboard welcome banner) */}
      <div className="relative hidden lg:flex lg:w-[46%] flex-col justify-between overflow-hidden border-r border-border bg-surface p-10">
        <img
          src={isDark ? flowerDark : flowerLight}
          alt="Luminous blue lily illustration"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-95"
        />
        <div
          className={
            isDark
              ? 'relative z-10 flex flex-col justify-between h-full'
              : 'relative z-10 flex flex-col justify-between h-full'
          }
        >
          <Link to="/" className="w-fit">
            <BrandLogo />
          </Link>

          <div className="max-w-sm rounded-lg border border-border/70 bg-card/75 p-6 backdrop-blur-sm">
            <p className="text-base font-medium leading-relaxed text-text">
              &ldquo;Quiet focus, steady habits, and intentional reflection — all in one
              calm workspace.&rdquo;
            </p>
            <p className="mt-2.5 text-xs text-text-secondary">
              DAYMARK · Personal Productivity
            </p>
          </div>
        </div>
      </div>

      {/* Form column */}
      <div className="flex flex-1 flex-col">
        <header className="flex h-topbar items-center justify-between px-6 lg:justify-end">
          <div className="lg:hidden">
            <BrandLogo />
          </div>
          <ThemeToggle />
        </header>

        <main className="flex flex-1 items-center justify-center px-6 py-8">
          <div className="w-full max-w-md space-y-6">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold tracking-tight text-text">{title}</h1>
              {subtitle && <p className="text-sm text-text-secondary">{subtitle}</p>}
            </div>

            <div className="rounded-lg border border-border bg-card p-6 shadow-card">
              {children}
            </div>

            {footer && <div className="text-center text-xs text-text-secondary">{footer}</div>}
          </div>
        </main>
      </div>
    </div>
  );
}
