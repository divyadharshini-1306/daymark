import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo, Button, Card, Input, Select, ThemeToggle } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../lib/api';
import { cn } from '../lib/utils';

const FOCUS_OPTIONS = [
  'Academics',
  'Career',
  'Fitness',
  'Personal development',
  'Finance',
  'Reading',
  'Well-being',
  'Hobbies',
];

const TIMEZONES = [
  Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  'UTC',
  'Asia/Kolkata',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Singapore',
];

export function OnboardingPage() {
  const { user, setUser } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const devVerificationToken = location.state?.devVerificationToken;

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [occupation, setOccupation] = useState(user?.occupation || '');
  const [timezone, setTimezone] = useState(
    user?.timezone && user.timezone !== 'UTC'
      ? user.timezone
      : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  );
  const [focusAreas, setFocusAreas] = useState(user?.focusAreas || []);
  const [notifications, setNotifications] = useState({
    eventReminders: true,
    goalDeadlines: true,
    habitReminders: true,
    dailyReminders: true,
  });
  const [saving, setSaving] = useState(false);

  const toggleFocus = (area) => {
    setFocusAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  };

  const handleSave = async (skip = false) => {
    setSaving(true);
    try {
      const payload = skip
        ? { theme }
        : { fullName, occupation, timezone, focusAreas, theme, notifications };
      const res = await api.patch('/auth/onboarding', payload);
      setUser(res.data.data.user);
      navigate('/', { replace: true });
    } catch {
      navigate('/', { replace: true });
    } finally {
      setSaving(false);
    }
  };

  const uniqueTimezones = Array.from(new Set(TIMEZONES));

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      <header className="flex h-topbar items-center justify-between border-b border-border bg-sidebar px-6">
        <BrandLogo />
        <ThemeToggle />
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-6 py-10">
        <Card className="w-full p-7 space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-primary">
              Workspace Setup
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-text">
              Make Daymark yours
            </h1>
            <p className="text-sm text-text-secondary">
              Configure a few optional preferences. You can change these anytime in Settings.
            </p>
          </div>

          {devVerificationToken && (
            <div className="rounded-md border border-accent/50 bg-primary-soft px-3.5 py-2.5 text-xs text-text">
              Email sending is not configured on localhost.{' '}
              <Link
                to={`/verify-email?token=${devVerificationToken}`}
                className="font-medium text-primary underline"
              >
                Verify your email now →
              </Link>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="Occupation (optional)"
              placeholder="e.g., Student, Designer, Engineer"
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Time zone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
            >
              {uniqueTimezones.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-text-secondary">Preferred theme</p>
              <div className="flex h-9 items-center justify-between rounded-md border border-border bg-bg px-3">
                <span className="text-xs text-text capitalize">{theme} theme</span>
                <ThemeToggle />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-text-secondary">Focus areas (optional)</p>
            <div className="flex flex-wrap gap-2">
              {FOCUS_OPTIONS.map((area) => {
                const selected = focusAreas.includes(area);
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() => toggleFocus(area)}
                    className={cn(
                      'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
                      selected
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-border bg-bg text-text-secondary hover:bg-surface hover:text-text'
                    )}
                  >
                    {area}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-text-secondary">Reminder preferences</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                ['eventReminders', 'Event reminders'],
                ['goalDeadlines', 'Goal deadlines'],
                ['habitReminders', 'Habit reminders'],
                ['dailyReminders', 'Daily reflection reminders'],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between rounded-md border border-border bg-bg px-3 py-2 text-xs text-text-secondary cursor-pointer"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={notifications[key]}
                    onChange={() =>
                      setNotifications((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                    className="h-3.5 w-3.5 accent-primary"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <Button variant="ghost" size="sm" onClick={() => handleSave(true)} disabled={saving}>
              Skip for now
            </Button>
            <Button onClick={() => handleSave(false)} loading={saving}>
              Finish Setup
            </Button>
          </div>
        </Card>
      </main>
    </div>
  );
}
