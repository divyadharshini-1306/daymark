import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Save, Search } from 'lucide-react';
import { Badge, Button, Card, Input, Textarea } from '../components/ui';
import { MoodScale } from '../components/dashboard/MoodScale';
import api from '../lib/api';
import { toDateKey } from '../lib/dateUtils';
import { cn } from '../lib/utils';

const MOOD_OPTIONS = [
  'Happy',
  'Motivated',
  'Calm',
  'Neutral',
  'Tired',
  'Stressed',
  'Overwhelmed',
];

function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return toDateKey(dt);
}

const EMPTY_FORM = {
  moodScore: 7,
  moodCategory: 'Calm',
  wentWell: '',
  proudOf: '',
  gratefulForText: '',
  difficult: '',
  lesson: '',
  winOfToday: '',
  tomorrowFocus: '',
};

export function ReflectionPage() {
  const [dateKey, setDateKey] = useState(toDateKey());
  const [form, setForm] = useState(EMPTY_FORM);
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const loadEntry = useCallback(async () => {
    setMessage('');
    const res = await api.get(`/reflections/${dateKey}`);
    const d = res.data.data;
    if (d) {
      setForm({
        moodScore: d.moodScore || 7,
        moodCategory: d.moodCategory || 'Calm',
        wentWell: d.wentWell || '',
        proudOf: d.proudOf || '',
        gratefulForText: Array.isArray(d.gratefulFor) ? d.gratefulFor.join('\n') : '',
        difficult: d.difficult || '',
        lesson: d.lesson || '',
        winOfToday: d.winOfToday || '',
        tomorrowFocus: d.tomorrowFocus || '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [dateKey]);

  const loadHistory = useCallback(async () => {
    const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    const res = await api.get(`/reflections${q}`);
    setHistory(res.data.data || []);
  }, [search]);

  useEffect(() => {
    loadEntry();
  }, [loadEntry]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const gratefulFor = form.gratefulForText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5);

      await api.put(`/reflections/${dateKey}`, {
        moodScore: form.moodScore,
        moodCategory: form.moodCategory,
        wentWell: form.wentWell,
        proudOf: form.proudOf,
        gratefulFor,
        difficult: form.difficult,
        lesson: form.lesson,
        winOfToday: form.winOfToday,
        tomorrowFocus: form.tomorrowFocus,
      });
      setMessage('Reflection saved.');
      await loadHistory();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Main writing canvas */}
      <div className="space-y-5 lg:col-span-8">
        <Card className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDateKey((k) => shiftDateKey(k, -1))}
              aria-label="Previous day"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-bg text-text-secondary hover:bg-surface hover:text-text"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              className="h-8 rounded-md border border-border bg-bg px-2.5 text-xs font-medium text-text"
            />
            <button
              type="button"
              onClick={() => setDateKey((k) => shiftDateKey(k, 1))}
              aria-label="Next day"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-bg text-text-secondary hover:bg-surface hover:text-text"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            {message && <span className="text-xs text-status-success">{message}</span>}
            <Button size="sm" onClick={handleSave} loading={saving}>
              <Save className="h-3.5 w-3.5" />
              Save Entry
            </Button>
          </div>
        </Card>

        <Card className="p-6 space-y-5">
          <MoodScale
            value={form.moodScore}
            onChange={(score) => setForm({ ...form, moodScore: score })}
            label="Mood scale (1 to 10)"
          />

          <div className="space-y-2">
            <p className="text-xs font-medium text-text-secondary">Mood category</p>
            <div className="flex flex-wrap gap-2">
              {MOOD_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setForm({ ...form, moodCategory: option })}
                  className={cn(
                    'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
                    form.moodCategory === option
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-border bg-bg text-text-secondary hover:bg-surface hover:text-text'
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-5">
          <Textarea
            label="What went well today?"
            rows={3}
            value={form.wentWell}
            onChange={(e) => setForm({ ...form, wentWell: e.target.value })}
            placeholder="Notice even small moments of progress or ease..."
          />
          <Textarea
            label="Something I'm proud of"
            rows={2}
            value={form.proudOf}
            onChange={(e) => setForm({ ...form, proudOf: e.target.value })}
          />
          <Textarea
            label="Three things I'm grateful for (one per line)"
            rows={3}
            value={form.gratefulForText}
            onChange={(e) => setForm({ ...form, gratefulForText: e.target.value })}
            placeholder="Morning sunlight&#10;Helpful conversation&#10;Quiet focus hour"
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Textarea
              label="What was difficult?"
              rows={3}
              value={form.difficult}
              onChange={(e) => setForm({ ...form, difficult: e.target.value })}
            />
            <Textarea
              label="What can I learn from it?"
              rows={3}
              value={form.lesson}
              onChange={(e) => setForm({ ...form, lesson: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Textarea
              label="Win of today"
              rows={2}
              value={form.winOfToday}
              onChange={(e) => setForm({ ...form, winOfToday: e.target.value })}
            />
            <Textarea
              label="Tomorrow's focus"
              rows={2}
              value={form.tomorrowFocus}
              onChange={(e) => setForm({ ...form, tomorrowFocus: e.target.value })}
            />
          </div>
        </Card>
      </div>

      {/* Journal history & search */}
      <Card className="p-5 space-y-4 lg:col-span-4 h-fit">
        <div>
          <h3 className="text-[15px] font-semibold text-text">Journal History</h3>
          <p className="text-xs text-text-secondary">One reflection entry per date</p>
        </div>

        <Input
          leftIcon={Search}
          placeholder="Search entries..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="max-h-[520px] overflow-y-auto divide-y divide-border/70">
          {history.length === 0 ? (
            <p className="py-6 text-center text-xs text-text-muted">No entries found.</p>
          ) : (
            history.map((entry) => (
              <button
                key={entry._id}
                type="button"
                onClick={() => setDateKey(entry.dateKey)}
                className={cn(
                  'w-full px-2.5 py-3 text-left transition-colors hover:bg-surface/60 rounded-md',
                  entry.dateKey === dateKey && 'bg-primary-soft/60'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-text">{entry.dateKey}</span>
                  <Badge variant="primary">
                    {entry.moodCategory} · {entry.moodScore}/10
                  </Badge>
                </div>
                {(entry.winOfToday || entry.wentWell) && (
                  <p className="mt-1 line-clamp-2 text-[11px] text-text-secondary">
                    {entry.winOfToday || entry.wentWell}
                  </p>
                )}
              </button>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
