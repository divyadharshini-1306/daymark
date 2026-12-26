import { useEffect, useRef, useState } from 'react';
import { Camera, Save } from 'lucide-react';
import { Badge, Button, Card, Input, ProgressBar, Textarea } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { getInitials } from '../lib/utils';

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

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const fileRef = useRef(null);

  const [editing, setEditing] = useState(false);
  const [activeGoals, setActiveGoals] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    occupation: '',
    location: '',
    dateOfBirth: '',
    bio: '',
    focusAreas: [],
  });

  useEffect(() => {
    api.get('/users/profile').then((res) => {
      const u = res.data.data.user;
      setUser(u);
      setActiveGoals(res.data.data.activeGoals || []);
      setForm({
        fullName: u.fullName || '',
        occupation: u.occupation || '',
        location: u.location || '',
        dateOfBirth: u.dateOfBirth || '',
        bio: u.bio || '',
        focusAreas: u.focusAreas || [],
      });
    });
  }, [setUser]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await api.patch('/users/profile', form);
      setUser(res.data.data.user);
      setEditing(false);
      setMessage('Profile updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setMessage('');
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      const res = await api.post('/users/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUser(res.data.data.user);
      setMessage('Profile picture updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleFocus = (area) => {
    setForm((prev) => ({
      ...prev,
      focusAreas: prev.focusAreas.includes(area)
        ? prev.focusAreas.filter((a) => a !== area)
        : [...prev.focusAreas, area],
    }));
  };

  const avatarSrc = user?.avatarUrl
    ? user.avatarUrl.startsWith('http')
      ? user.avatarUrl
      : `http://localhost:5000${user.avatarUrl}`
    : '';

  const joined = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      })
    : '';

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {message && (
        <div className="rounded-md border border-status-success/30 bg-status-success-soft px-3.5 py-2 text-xs text-status-success">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-md border border-status-danger/30 bg-status-danger-soft px-3.5 py-2 text-xs text-status-danger">
          {error}
        </div>
      )}

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-accent/60 bg-primary-soft text-xl font-semibold text-primary">
                {avatarSrc ? (
                  <img src={avatarSrc} alt={user?.fullName} className="h-full w-full object-cover" />
                ) : (
                  getInitials(user?.fullName)
                )}
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Upload profile picture"
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card text-text-secondary hover:text-primary shadow-subtle"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleAvatarUpload}
              />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-text">{user?.fullName}</h2>
              <p className="text-xs text-text-secondary">{user?.email}</p>
              <p className="text-[11px] text-text-muted mt-0.5">
                {user?.occupation || 'Member'}
                {user?.location ? ` · ${user.location}` : ''}
                {joined ? ` · Joined ${joined}` : ''}
              </p>
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={() => setEditing((v) => !v)}>
            {editing ? 'Cancel' : 'Edit Profile'}
          </Button>
        </div>

        {(user?.focusAreas || []).length > 0 && !editing && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {user.focusAreas.map((area) => (
              <Badge key={area} variant="primary">
                {area}
              </Badge>
            ))}
          </div>
        )}
      </Card>

      {editing ? (
        <Card className="p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
              <Input
                label="Occupation"
                value={form.occupation}
                onChange={(e) => setForm({ ...form, occupation: e.target.value })}
              />
              <Input
                label="Location"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
              <Input
                label="Date of birth"
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              />
            </div>
            <Textarea
              label="About me"
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />
            <div className="space-y-2">
              <p className="text-xs font-medium text-text-secondary">Focus areas</p>
              <div className="flex flex-wrap gap-2">
                {FOCUS_OPTIONS.map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => toggleFocus(area)}
                    className={
                      form.focusAreas.includes(area)
                        ? 'rounded-md border border-primary bg-primary-soft px-3 py-1 text-xs font-medium text-primary'
                        : 'rounded-md border border-border bg-bg px-3 py-1 text-xs font-medium text-text-secondary hover:bg-surface'
                    }
                  >
                    {area}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" loading={saving}>
                <Save className="h-3.5 w-3.5" />
                Save Profile
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <>
          <Card className="p-6 space-y-2">
            <h3 className="text-[15px] font-semibold text-text">About Me</h3>
            <p className="text-xs leading-relaxed text-text-secondary">
              {user?.bio || 'No bio added yet. Click Edit Profile to tell a little about yourself.'}
            </p>
          </Card>

          <Card className="p-6 space-y-4">
            <h3 className="text-[15px] font-semibold text-text">Active Goals</h3>
            {activeGoals.length === 0 ? (
              <p className="text-xs text-text-muted">No active goals right now.</p>
            ) : (
              <div className="space-y-3">
                {activeGoals.map((g) => (
                  <div key={g._id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-text">{g.title}</span>
                      <span className="text-text-secondary">{g.progress}%</span>
                    </div>
                    <ProgressBar value={g.progress} />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
