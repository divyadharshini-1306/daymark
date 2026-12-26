import { NavLink } from 'react-router-dom';
import { MOBILE_BOTTOM_ITEMS } from '../../config/navigation';
import { cn } from '../../lib/utils';

export function MobileBottomNav() {
  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-0 inset-x-0 z-30 flex h-14 items-center justify-around border-t border-border bg-sidebar/95 backdrop-blur md:hidden"
    >
      {MOBILE_BOTTOM_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center justify-center gap-0.5 px-2 py-1 text-[10px] font-medium transition-colors',
                isActive ? 'text-primary' : 'text-text-muted hover:text-text'
              )
            }
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
            <span>{item.shortLabel || item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
