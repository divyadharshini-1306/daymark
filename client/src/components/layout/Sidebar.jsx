import { NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { BrandLogo } from '../ui';
import { ACCOUNT_NAV_ITEMS, PRIMARY_NAV_ITEMS } from '../../config/navigation';
import { cn } from '../../lib/utils';

function SidebarLink({ item, collapsed, onNavigate }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-md text-sm font-medium transition-colors',
          collapsed ? 'h-10 w-10 justify-center mx-auto' : 'h-9 px-3',
          isActive
            ? 'bg-primary-soft text-primary'
            : 'text-text-secondary hover:bg-surface hover:text-text'
        )
      }
    >
      <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
      {!collapsed && <span className="truncate">{item.label}</span>}

      {/* Clean hover tooltip when sidebar is collapsed */}
      {collapsed && (
        <span
          role="tooltip"
          className="pointer-events-none fixed left-[76px] z-50 whitespace-nowrap rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-text opacity-0 shadow-popover transition-opacity group-hover:opacity-100"
        >
          {item.label}
        </span>
      )}
    </NavLink>
  );
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={cn(
          'hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 z-30 border-r border-border bg-sidebar transition-[width] duration-200',
          collapsed ? 'md:w-sidebar-collapsed' : 'md:w-sidebar'
        )}
        aria-label="Sidebar navigation"
      >
        {/* Brand header */}
        <div
          className={cn(
            'flex h-topbar shrink-0 items-center border-b border-border/70 px-4',
            collapsed && 'justify-center px-0'
          )}
        >
          <NavLink to="/" className="focus:outline-none">
            <BrandLogo collapsed={collapsed} />
          </NavLink>
        </div>

        {/* Navigation groups */}
        <nav className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
          <div className="space-y-1">
            {!collapsed && (
              <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-text-muted">
                Workspace
              </p>
            )}
            {PRIMARY_NAV_ITEMS.map((item) => (
              <SidebarLink key={item.to} item={item} collapsed={collapsed} />
            ))}
          </div>

          <div className="space-y-3 pt-4">
            <div className="border-t border-border pt-3 space-y-1">
              {!collapsed && (
                <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-text-muted">
                  Account
                </p>
              )}
              {ACCOUNT_NAV_ITEMS.map((item) => (
                <SidebarLink key={item.to} item={item} collapsed={collapsed} />
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={cn(
                'flex items-center gap-2.5 rounded-md border border-border bg-bg text-xs font-medium text-text-secondary transition-colors hover:bg-surface hover:text-text',
                collapsed ? 'h-9 w-9 justify-center mx-auto' : 'h-8 w-full px-3'
              )}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <>
                  <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
                  <span>Collapse</span>
                </>
              )}
            </button>
          </div>
        </nav>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-[#101827]/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 flex h-full w-64 flex-col border-r border-border bg-sidebar shadow-popover">
            <div className="flex h-topbar items-center justify-between border-b border-border px-4">
              <BrandLogo />
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="rounded-md p-1.5 text-text-secondary hover:bg-surface hover:text-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
              <div className="space-y-1">
                {PRIMARY_NAV_ITEMS.map((item) => (
                  <SidebarLink
                    key={item.to}
                    item={item}
                    collapsed={false}
                    onNavigate={onCloseMobile}
                  />
                ))}
              </div>
              <div className="border-t border-border pt-3 space-y-1">
                {ACCOUNT_NAV_ITEMS.map((item) => (
                  <SidebarLink
                    key={item.to}
                    item={item}
                    collapsed={false}
                    onNavigate={onCloseMobile}
                  />
                ))}
              </div>
            </nav>
          </aside>
        </div>
      )}
    </>
  );
}
