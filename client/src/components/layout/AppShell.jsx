import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { MobileBottomNav } from './MobileBottomNav';
import { CommandSearchModal } from './CommandSearchModal';
import { ALL_NAV_ITEMS } from '../../config/navigation';
import { useAuth } from '../../context/AuthContext';
import api from '../../lib/api';
import { cn, getGreeting } from '../../lib/utils';
import { formatDisplayDate } from '../../lib/dateUtils';

const SIDEBAR_STORAGE_KEY = 'daymark-sidebar-collapsed';

export function AppShell() {
  const location = useLocation();
  const { user, setUser } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof user?.preferences?.sidebarCollapsed === 'boolean') {
      return user.preferences.sidebarCollapsed;
    }
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    } catch {
      // Ignore
    }
  }, [collapsed]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleToggleSidebar = async () => {
    const next = !collapsed;
    setCollapsed(next);
    if (user) {
      try {
        const res = await api.patch('/users/preferences', { sidebarCollapsed: next });
        setUser(res.data.data.user);
      } catch {
        // Keep local preference active
      }
    }
  };

  const firstName = (user?.fullName || 'there').split(' ')[0];
  const isDashboard = location.pathname === '/';
  const currentNav = ALL_NAV_ITEMS.find((item) => item.to === location.pathname);

  const pageTitle = isDashboard
    ? `${getGreeting()}, ${firstName}`
    : currentNav?.label || 'Daymark';

  const pageSubtitle = isDashboard
    ? formatDisplayDate(new Date())
    : currentNav?.description || '';

  return (
    <div className="min-h-screen bg-bg text-text">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={handleToggleSidebar}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={cn(
          'flex min-h-screen flex-col transition-[padding-left] duration-200',
          collapsed ? 'md:pl-sidebar-collapsed' : 'md:pl-sidebar'
        )}
      >
        <Topbar
          title={pageTitle}
          subtitle={pageSubtitle}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-5 pb-20 md:px-6 md:py-6 md:pb-8">
          <Outlet />
        </main>
      </div>

      <MobileBottomNav />
      <CommandSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
