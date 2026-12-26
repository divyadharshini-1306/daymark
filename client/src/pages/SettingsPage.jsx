import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  Download,
  Palette,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { Badge, Button, Card, Input, Select, ThemeToggle } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../lib/api';
import { cn } from '../lib/utils';

const TABS = [
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'account', label: 'Account', icon: User },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'privacy', label: 'Privacy', icon: Trash2 },
];

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('appearance');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Account state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailChangeToken, setEmailChangeToken] = useState('');
  const [devEmailToken, setDevEmailToken] = useState('');

  // Security state
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [sessions, setSessions] = useState([]);
  const [twoFactorSetup, setTwoFactorSetup] = useState(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [disable2FAPw, setDisable2FAPw] = useState('');

  // Notifications & calendar
  const [notifPrefs, setNotifPrefs] = useState(user?.preferences?.notifications || {});
  const [calPrefs, setCalPrefs] = useState(user?.preferences?.calendar || {});
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC');

  // Privacy deletion
  const [deleteForm, setDeleteForm] = useState({ currentPassword: '', confirmation: '' });

  const flash = (msg, err = '') => {
    setNotice(msg);
    setError(err);
  };

  useEffect(() => {
    if (activeTab === 'security') {
      api.get('/sessions').then((res) => setSessions(res.data.data || []));
    }
  }, [activeTab]);

  const handleSavePreferences = async (patch, successText = 'Preferences saved.') => {
    flash('');
    try {
      const res = await api.patch('/users/preferences', patch);
      setUser(res.data.data.user);
      flash(successText);
    } catch (err) {
      flash('', err.message);
    }
  };

  const handleUpdateName = async (e) => {
    e.preventDefault();
    try {
      const res = await api.patch('/users/profile', { fullName });
      setUser(res.data.data.user);
      flash('Account name updated.');
    } catch (err) {
      flash('', err.message);
    }
  };

  const handleRequestEmailChange = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/users/request-email-change', {
        newEmail,
        currentPassword: emailPassword,
      });
      setDevEmailToken(res.data.data?.devEmailChangeToken || '');
      flash(res.data.message);
    } catch (err) {
      flash('', err.message);
    }
  };

  const handleConfirmEmailChange = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/users/confirm-email-change', { token: emailChangeToken });
      setUser(res.data.data.user);
      setNewEmail('');
      setEmailPassword('');
      setEmailChangeToken('');
      setDevEmailToken('');
      flash('Email address updated.');
    } catch (err) {
      flash('', err.message);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/users/change-password', pwForm);
      setPwForm({ currentPassword: '', newPassword: '' });
      flash(res.data.message);
      const sessRes = await api.get('/sessions');
      setSessions(sessRes.data.data || []);
    } catch (err) {
      flash('', err.message);
    }
  };

  const handleRevokeSession = async (id) => {
    await api.delete(`/sessions/${id}`);
    const res = await api.get('/sessions');
    setSessions(res.data.data || []);
    flash('Session revoked.');
  };

  const handleRevokeOthers = async () => {
    const res = await api.post('/sessions/revoke-others');
    const sRes = await api.get('/sessions');
    setSessions(sRes.data.data || []);
    flash(res.data.message);
  };

  const handleStart2FA = async () => {
    const res = await api.post('/users/2fa/setup');
    setTwoFactorSetup(res.data.data);
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/users/2fa/verify', { code: twoFactorCode });
      setRecoveryCodes(res.data.data.recoveryCodes || []);
      setTwoFactorSetup(null);
      setTwoFactorCode('');
      setUser({ ...user, twoFactor: { enabled: true } });
      flash('Two-factor authentication enabled.');
    } catch (err) {
      flash('', err.message);
    }
  };

  const handleDisable2FA = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users/2fa/disable', { currentPassword: disable2FAPw });
      setDisable2FAPw('');
      setUser({ ...user, twoFactor: { enabled: false } });
      flash('Two-factor authentication disabled.');
    } catch (err) {
      flash('', err.message);
    }
  };

  const handleExport = async () => {
    const res = await api.get('/users/export', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'daymark-personal-data.json';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    try {
      await api.delete('/users/account', { data: deleteForm });
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      flash('', err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <Card className="p-2 lg:col-span-3 h-fit">
        <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  flash('');
                }}
                className={cn(
                  'flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors',
                  active
                    ? 'bg-primary-soft text-primary'
                    : 'text-text-secondary hover:bg-surface hover:text-text'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </Card>

      <Card className="p-6 lg:col-span-9 space-y-5">
        {notice && (
          <div className="rounded-md border border-status-success/30 bg-status-success-soft px-3.5 py-2 text-xs text-status-success">
            {notice}
          </div>
        )}
        {error && (
          <div className="rounded-md border border-status-danger/30 bg-status-danger-soft px-3.5 py-2 text-xs text-status-danger">
            {error}
          </div>
        )}

        {activeTab === 'appearance' && (
          <div className="space-y-4">
            <h2 className="text-[15px] font-semibold text-text">Appearance</h2>
            <div className="flex items-center justify-between rounded-md border border-border bg-bg px-4 py-3.5">
              <div>
                <p className="text-sm font-medium text-text">Theme</p>
                <p className="text-xs text-text-secondary capitalize">
                  Active: {theme} theme (saved to your account)
                </p>
              </div>
              <ThemeToggle
                onChange={(next) => handleSavePreferences({ theme: next }, `Switched to ${next} theme.`)}
              />
            </div>
          </div>
        )}

        {activeTab === 'account' && (
          <div className="space-y-6">
            <form onSubmit={handleUpdateName} className="space-y-3">
              <h2 className="text-[15px] font-semibold text-text">Personal Information</h2>
              <Input
                label="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <Button type="submit" size="sm">Save Name</Button>
            </form>

            <div className="border-t border-border pt-5 space-y-3">
              <h3 className="text-sm font-semibold text-text">Change Email</h3>
              <p className="text-xs text-text-secondary">Current email: {user?.email}</p>
              <form onSubmit={handleRequestEmailChange} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="New email"
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                />
                <Input
                  label="Current password"
                  type="password"
                  value={emailPassword}
                  onChange={(e) => setEmailPassword(e.target.value)}
                />
                <div>
                  <Button type="submit" size="sm" variant="secondary">
                    Request Verification Token
                  </Button>
                </div>
              </form>
              {devEmailToken && (
                <p className="text-[11px] text-primary break-all">
                  Localhost dev token: <code>{devEmailToken}</code>
                </p>
              )}
              <form onSubmit={handleConfirmEmailChange} className="flex items-end gap-2 pt-2">
                <Input
                  label="Confirm email change token"
                  value={emailChangeToken}
                  onChange={(e) => setEmailChangeToken(e.target.value)}
                />
                <Button type="submit" size="md">Confirm</Button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="space-y-6">
            <form onSubmit={handleChangePassword} className="space-y-3">
              <h2 className="text-[15px] font-semibold text-text">Change Password</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Current password"
                  type="password"
                  required
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                />
                <Input
                  label="New password"
                  type="password"
                  required
                  placeholder="Min 8 chars, upper, lower & number"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                />
              </div>
              <Button type="submit" size="sm">Update Password</Button>
            </form>

            <div className="border-t border-border pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-text">Two-Factor Authentication</h3>
                <Badge variant={user?.twoFactor?.enabled ? 'success' : 'neutral'}>
                  {user?.twoFactor?.enabled ? 'Enabled' : 'Disabled'}
                </Badge>
              </div>
              {!user?.twoFactor?.enabled ? (
                twoFactorSetup ? (
                  <form onSubmit={handleVerify2FA} className="space-y-3 rounded-md border border-border bg-bg p-4">
                    <p className="text-xs text-text-secondary">
                      Secret key: <code className="font-semibold text-text">{twoFactorSetup.secret}</code>
                    </p>
                    <div className="flex items-end gap-2">
                      <Input
                        label="6-digit authenticator code"
                        value={twoFactorCode}
                        onChange={(e) => setTwoFactorCode(e.target.value)}
                      />
                      <Button type="submit" size="md">Verify & Enable</Button>
                    </div>
                  </form>
                ) : (
                  <Button size="sm" variant="secondary" onClick={handleStart2FA}>
                    Set Up 2FA
                  </Button>
                )
              ) : (
                <form onSubmit={handleDisable2FA} className="flex items-end gap-2">
                  <Input
                    label="Confirm password to disable 2FA"
                    type="password"
                    value={disable2FAPw}
                    onChange={(e) => setDisable2FAPw(e.target.value)}
                  />
                  <Button type="submit" size="md" variant="danger">Disable</Button>
                </form>
              )}
              {recoveryCodes.length > 0 && (
                <div className="rounded-md border border-accent/50 bg-primary-soft p-3 space-y-1">
                  <p className="text-xs font-semibold text-text">Recovery Codes (save safely)</p>
                  <div className="grid grid-cols-2 gap-1 text-xs font-mono text-text-secondary">
                    {recoveryCodes.map((c) => <span key={c}>{c}</span>)}
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-border pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-text">Active Sessions</h3>
                <Button size="sm" variant="outline" onClick={handleRevokeOthers}>
                  Logout other sessions
                </Button>
              </div>
              <div className="space-y-2">
                {sessions.map((s) => (
                  <div
                    key={s._id}
                    className="flex items-center justify-between gap-3 rounded-md border border-border bg-bg px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-text">
                        {s.userAgent}{' '}
                        {s.isCurrent && <Badge variant="primary" className="ml-1">Current</Badge>}
                      </p>
                      <p className="text-[11px] text-text-muted">IP: {s.ipAddress}</p>
                    </div>
                    {!s.isCurrent && (
                      <Button size="sm" variant="danger" onClick={() => handleRevokeSession(s._id)}>
                        Revoke
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="space-y-4">
            <h2 className="text-[15px] font-semibold text-text">In-App Notifications</h2>
            <p className="text-xs text-text-secondary">
              Persistent in-app reminders processed by the local BullMQ worker.
            </p>
            <div className="space-y-2">
              {[
                ['eventReminders', 'Event reminders'],
                ['goalDeadlines', 'Goal deadlines'],
                ['habitReminders', 'Habit reminders'],
                ['dailyReminders', 'Daily reflection reminders'],
                ['weeklySummaries', 'Weekly summaries'],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between rounded-md border border-border bg-bg px-4 py-3 text-sm text-text"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(notifPrefs[key])}
                    onChange={() =>
                      setNotifPrefs((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                    className="h-4 w-4 accent-primary"
                  />
                </label>
              ))}
            </div>
            <Button
              size="sm"
              onClick={() => handleSavePreferences({ notifications: notifPrefs }, 'Notification preferences saved.')}
            >
              Save Notification Settings
            </Button>
          </div>
        )}

        {activeTab === 'calendar' && (
          <div className="space-y-4">
            <h2 className="text-[15px] font-semibold text-text">Calendar Preferences</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Default view"
                value={calPrefs.defaultView || 'dayGridMonth'}
                onChange={(e) => setCalPrefs({ ...calPrefs, defaultView: e.target.value })}
              >
                <option value="dayGridMonth">Month</option>
                <option value="timeGridWeek">Week</option>
                <option value="timeGridDay">Day</option>
                <option value="listWeek">Agenda</option>
              </Select>
              <Select
                label="First day of week"
                value={String(calPrefs.firstDayOfWeek ?? 0)}
                onChange={(e) =>
                  setCalPrefs({ ...calPrefs, firstDayOfWeek: Number(e.target.value) })
                }
              >
                <option value="0">Sunday</option>
                <option value="1">Monday</option>
              </Select>
              <Input
                label="Default reminder (mins before)"
                type="number"
                min="0"
                value={calPrefs.defaultReminderMinutes ?? 15}
                onChange={(e) =>
                  setCalPrefs({ ...calPrefs, defaultReminderMinutes: Number(e.target.value) })
                }
              />
              <Input
                label="Time zone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              />
            </div>
            <Button
              size="sm"
              onClick={() =>
                handleSavePreferences({ calendar: calPrefs, timezone }, 'Calendar preferences saved.')
              }
            >
              Save Calendar Settings
            </Button>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-[15px] font-semibold text-text">Download Personal Data</h2>
              <p className="text-xs text-text-secondary">
                Export all your goals, tasks, habits, reflections, events, and logs as JSON.
              </p>
              <Button size="sm" variant="secondary" onClick={handleExport}>
                <Download className="h-3.5 w-3.5" />
                Download JSON Export
              </Button>
            </div>

            <div className="border-t border-border pt-5 space-y-3">
              <h3 className="text-sm font-semibold text-status-danger">Delete Account</h3>
              <p className="text-xs text-text-secondary">
                This permanently deletes your profile, sessions, and all Daymark records.
              </p>
              <form onSubmit={handleDeleteAccount} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Current password"
                  type="password"
                  required
                  value={deleteForm.currentPassword}
                  onChange={(e) =>
                    setDeleteForm({ ...deleteForm, currentPassword: e.target.value })
                  }
                />
                <Input
                  label='Type "DELETE" to confirm'
                  required
                  value={deleteForm.confirmation}
                  onChange={(e) =>
                    setDeleteForm({ ...deleteForm, confirmation: e.target.value })
                  }
                />
                <div>
                  <Button type="submit" size="sm" variant="danger">
                    Permanently Delete Account
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
