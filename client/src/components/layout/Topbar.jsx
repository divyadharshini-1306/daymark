import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, LogOut, Menu, Search } from 'lucide-react';
import { ThemeToggle } from '../ui';
import { useAuth } from '../../context/AuthContext';
import api from '../../lib/api';
import { getInitials } from '../../lib/utils';

export function Topbar({
  title,
  subtitle,
  onOpenMobileMenu,
  onOpenSearch,
}) {
  const { user, logout, setUser } = useAuth();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);

  const userName = user?.fullName || 'User';

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!user) return;
    api
      .get('/notifications')
      .then((res) => {
        setNotifications(res.data.data?.items || []);
        setUnreadCount(res.data.data?.unreadCount || 0);
      })
      .catch(() => {});
  }, [user, notifOpen]);

  const handleThemePersist = async (nextTheme) => {
    if (!user) return;
    try {
      const res = await api.patch('/users/preferences', { theme: nextTheme });
      setUser(res.data.data.user);
    } catch {
      // Keep local theme active even if network fails briefly
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const avatarSrc = user?.avatarUrl
    ? user.avatarUrl.startsWith('http')
      ? user.avatarUrl
      : `http://localhost:5000${user.avatarUrl}`
    : '';

  return (
    <header className="sticky top-0 z-20 flex h-topbar items-center justify-between gap-4 border-b border-border bg-bg/95 px-4 backdrop-blur md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-text-secondary hover:bg-surface hover:text-text md:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-[17px] font-semibold tracking-tight text-text leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="truncate text-xs text-text-secondary leading-tight mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden sm:flex h-8 w-44 lg:w-56 items-center justify-between rounded-md border border-border bg-card px-2.5 text-xs text-text-muted transition-colors hover:border-accent hover:text-text-secondary"
          aria-label="Search Daymark"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            <span>Search...</span>
          </span>
          <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] font-medium text-text-secondary">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Open search"
          className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-text-secondary hover:bg-surface hover:text-text sm:hidden"
        >
          <Search className="h-4 w-4" />
        </button>

        {/* Notifications popover */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className="relative flex h-8 w-8 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface hover:text-text"
          >
            <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-bg" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-lg border border-border bg-card p-2 shadow-popover">
              <div className="flex items-center justify-between px-2.5 py-1.5">
                <span className="text-xs font-semibold text-text">
                  Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    <CheckCheck className="h-3 w-3" />
                    Mark read
                  </button>
                )}
              </div>
              <div className="mt-1 max-h-64 overflow-y-auto divide-y divide-border/70">
                {notifications.length === 0 ? (
                  <p className="px-2.5 py-5 text-center text-xs text-text-muted">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-start gap-2.5 rounded-md px-2.5 py-2.5 hover:bg-surface/60"
                    >
                      <span
                        className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                          !item.read ? 'bg-primary' : 'bg-border-strong'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-text">{item.title}</p>
                        {item.message && (
                          <p className="text-[11px] text-text-secondary mt-0.5">{item.message}</p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="mt-1 border-t border-border pt-1.5 px-2.5">
                <Link
                  to="/settings"
                  onClick={() => setNotifOpen(false)}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  Manage reminder preferences
                </Link>
              </div>
            </div>
          )}
        </div>

        <ThemeToggle onChange={handleThemePersist} />

        <Link
          to="/profile"
          aria-label="Open profile"
          className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-accent/60 bg-primary-soft text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
        >
          {avatarSrc ? (
            <img src={avatarSrc} alt={userName} className="h-full w-full object-cover" />
          ) : (
            getInitials(userName)
          )}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Log out"
          title="Log out"
          className="flex h-8 w-8 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface hover:text-status-danger"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>
    </header>
  );
}
