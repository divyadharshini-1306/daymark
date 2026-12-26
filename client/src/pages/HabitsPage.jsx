import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  ProgressBar,
  Select,
  Textarea,
} from '../components/ui';
import { HabitTrackerTable } from '../components/dashboard/HabitTrackerTable';
import api from '../lib/api';
import { getMonthName, toDateKey } from '../lib/dateUtils';

export function HabitsPage() {
  const today = useMemo(() => new Date(), []);
  const todayKey = toDateKey(today);

  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [board, setBoard] = useState({ habits: [], logs: {}, daysInMonth: 30 });
  const [showArchived, setShowArchived] = useState(false);

  // Habit modal
  const [habitModal, setHabitModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [habitForm, setHabitForm] = useState({
    name: '',
    category: 'Personal',
    frequency: 'daily',
    targetPerMonth: 30,
  });

  // Monthly reflection & notes
  const [monthly, setMonthly] = useState({
    intention: '',
    notes: '',
    wentWell: '',
    notAsPlanned: '',
    accomplished: '',
    improve: '',
  });
  const [savingMonthly, setSavingMonthly] = useState(false);
  const [monthlyMsg, setMonthlyMsg] = useState('');

  // Daily Needs & Routine Tracker
  const [requirements, setRequirements] = useState({ items: [], completionRate: 0 });
  const [reqModal, setReqModal] = useState(false);
  const [reqForm, setReqForm] = useState({ name: '', unit: 'glasses', targetValue: 8 });

  const loadBoard = useCallback(async () => {
    const res = await api.get(
      `/habits/month?year=${year}&month=${month}&includeArchived=${showArchived}`
    );
    setBoard(res.data.data);
  }, [year, month, showArchived]);

  const loadMonthly = useCallback(async () => {
    const res = await api.get(`/reflections/monthly?year=${year}&month=${month}`);
    const d = res.data.data;
    setMonthly({
      intention: d.intention || '',
      notes: d.notes || '',
      wentWell: d.wentWell || '',
      notAsPlanned: d.notAsPlanned || '',
      accomplished: d.accomplished || '',
      improve: d.improve || '',
    });
  }, [year, month]);

  const loadRequirements = useCallback(async () => {
    const res = await api.get(`/requirements?dateKey=${todayKey}`);
    setRequirements(res.data.data);
  }, [todayKey]);

  useEffect(() => {
    loadBoard();
    loadMonthly();
  }, [loadBoard, loadMonthly]);

  useEffect(() => {
    loadRequirements();
  }, [loadRequirements]);

  const shiftMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setMonth(m);
    setYear(y);
  };

  const handleToggle = async (habitId, dateKey) => {
    await api.post('/habits/toggle', { habitId, dateKey });
    await loadBoard();
  };

  const openAddHabit = () => {
    setEditingHabit(null);
    setHabitForm({ name: '', category: 'Personal', frequency: 'daily', targetPerMonth: 30 });
    setHabitModal(true);
  };

  const openEditHabit = (habit) => {
    setEditingHabit(habit);
    setHabitForm({
      name: habit.name,
      category: habit.category || 'Personal',
      frequency: habit.frequency || 'daily',
      targetPerMonth: habit.targetPerMonth || 30,
    });
    setHabitModal(true);
  };

  const handleSaveHabit = async (e) => {
    e.preventDefault();
    if (!habitForm.name.trim()) return;
    if (editingHabit) {
      await api.patch(`/habits/${editingHabit._id}`, habitForm);
    } else {
      await api.post('/habits', habitForm);
    }
    setHabitModal(false);
    await loadBoard();
  };

  const handleDeleteHabit = async (id) => {
    await api.delete(`/habits/${id}`);
    await loadBoard();
  };

  const handleSaveMonthly = async () => {
    setSavingMonthly(true);
    setMonthlyMsg('');
    try {
      await api.put('/reflections/monthly', { year, month, ...monthly });
      setMonthlyMsg('Saved');
    } finally {
      setSavingMonthly(false);
    }
  };

  const handleCreateReq = async (e) => {
    e.preventDefault();
    if (!reqForm.name.trim()) return;
    await api.post('/requirements', reqForm);
    setReqForm({ name: '', unit: 'glasses', targetValue: 8 });
    setReqModal(false);
    await loadRequirements();
  };

  const handleLogReq = async (reqItem, val) => {
    await api.put('/requirements/logs', {
      requirementId: reqItem._id,
      dateKey: todayKey,
      actualValue: Number(val),
    });
    await loadRequirements();
  };

  const handleDeleteReq = async (id) => {
    await api.delete(`/requirements/${id}`);
    await loadRequirements();
  };

  return (
    <div className="space-y-5">
      {/* Header controls */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-bg text-text-secondary hover:bg-surface hover:text-text"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="min-w-[140px] text-center text-sm font-semibold text-text">
              {getMonthName(month)} {year}
            </div>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-bg text-text-secondary hover:bg-surface hover:text-text"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <label className="ml-2 flex items-center gap-1.5 text-xs text-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="accent-primary"
              />
              Show archived
            </label>
          </div>

          <Button size="sm" onClick={openAddHabit}>
            <Plus className="h-3.5 w-3.5" />
            Add Habit
          </Button>
        </div>

        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
          <label
            htmlFor="monthly-intention"
            className="text-xs font-medium text-text-secondary whitespace-nowrap"
          >
            Monthly intention
          </label>
          <input
            id="monthly-intention"
            type="text"
            value={monthly.intention}
            onChange={(e) => setMonthly({ ...monthly, intention: e.target.value })}
            placeholder="Set one clear focus for this month..."
            className="h-8 flex-1 rounded-md border border-border bg-bg px-3 text-xs text-text focus:border-accent focus:outline-none"
          />
          <Button size="sm" variant="secondary" onClick={handleSaveMonthly} loading={savingMonthly}>
            <Save className="h-3.5 w-3.5" />
            Save
          </Button>
        </div>
      </Card>

      {/* Full monthly habit matrix */}
      <Card className="overflow-hidden">
        {board.habits.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Activity}
              title="No habits yet"
              description="Add habits to track daily check-ins, completion percentages, and streaks."
              action={<Button size="sm" onClick={openAddHabit}>Add Habit</Button>}
            />
          </div>
        ) : (
          <HabitTrackerTable
            habits={board.habits.map((h) => ({ ...h, id: h._id }))}
            year={year}
            month={month}
            logs={board.logs}
            onToggle={handleToggle}
            showStats
          />
        )}
      </Card>

      {/* Habit management summary */}
      {board.habits.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {board.habits.map((h) => (
            <Card key={h._id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-text">{h.name}</p>
                <p className="text-[11px] text-text-secondary">
                  {h.category} · Streak: {h.streak}d · {h.completionRate}%
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditHabit(h)}
                  aria-label={`Edit ${h.name}`}
                  className="rounded p-1.5 text-text-muted hover:bg-surface hover:text-text"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteHabit(h._id)}
                  aria-label={`Delete ${h.name}`}
                  className="rounded p-1.5 text-text-muted hover:bg-surface hover:text-status-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Daily Needs & Routine Tracker */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-text">Daily Needs & Routine Tracker</h3>
            <p className="text-xs text-text-secondary">
              Today ({todayKey}) · {requirements.completionRate || 0}% completed
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setReqModal(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Requirement
          </Button>
        </div>

        {(requirements.items || []).length === 0 ? (
          <p className="text-xs text-text-muted py-2">
            Track daily targets like water intake, reading pages, sleep hours, or exercise minutes.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {requirements.items.map((item) => (
              <div key={item._id} className="rounded-md border border-border bg-bg p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-text">{item.name}</p>
                    <p className="text-[11px] text-text-secondary">
                      Target: {item.targetValue} {item.unit}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={item.completed ? 'success' : 'neutral'}>
                      {item.percent}%
                    </Badge>
                    <button
                      type="button"
                      onClick={() => handleDeleteReq(item._id)}
                      aria-label={`Delete ${item.name}`}
                      className="p-1 text-text-muted hover:text-status-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <ProgressBar value={item.percent} />
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    defaultValue={item.actualValue}
                    onBlur={(e) => handleLogReq(item, e.target.value)}
                    className="h-8 w-24 rounded-md border border-border bg-card px-2 text-xs text-text"
                  />
                  <span className="text-xs text-text-secondary">{item.unit}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto"
                    onClick={() => handleLogReq(item, item.targetValue)}
                  >
                    Mark done
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Monthly Notes & Reflection */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-text">Monthly Notes</h3>
            {monthlyMsg && <span className="text-xs text-status-success">{monthlyMsg}</span>}
          </div>
          <Textarea
            rows={8}
            value={monthly.notes}
            onChange={(e) => setMonthly({ ...monthly, notes: e.target.value })}
            placeholder="Capture observations, adjustments, or highlights from this month..."
          />
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-text">Monthly Reflection</h3>
            <Button size="sm" onClick={handleSaveMonthly} loading={savingMonthly}>
              <Save className="h-3.5 w-3.5" />
              Save Notes & Reflection
            </Button>
          </div>
          <div className="space-y-3">
            <Textarea
              label="What went well?"
              rows={2}
              value={monthly.wentWell}
              onChange={(e) => setMonthly({ ...monthly, wentWell: e.target.value })}
            />
            <Textarea
              label="What did not go as planned?"
              rows={2}
              value={monthly.notAsPlanned}
              onChange={(e) => setMonthly({ ...monthly, notAsPlanned: e.target.value })}
            />
            <Textarea
              label="What did I accomplish?"
              rows={2}
              value={monthly.accomplished}
              onChange={(e) => setMonthly({ ...monthly, accomplished: e.target.value })}
            />
            <Textarea
              label="What do I want to improve?"
              rows={2}
              value={monthly.improve}
              onChange={(e) => setMonthly({ ...monthly, improve: e.target.value })}
            />
          </div>
        </Card>
      </div>

      {/* Add/Edit Habit Modal */}
      <Modal
        open={habitModal}
        onClose={() => setHabitModal(false)}
        title={editingHabit ? 'Edit Habit' : 'Add Habit'}
      >
        <form onSubmit={handleSaveHabit} className="space-y-4">
          <Input
            label="Habit name"
            required
            value={habitForm.name}
            onChange={(e) => setHabitForm({ ...habitForm, name: e.target.value })}
            placeholder="e.g., Read 30 mins"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Category"
              value={habitForm.category}
              onChange={(e) => setHabitForm({ ...habitForm, category: e.target.value })}
            />
            <Select
              label="Frequency"
              value={habitForm.frequency}
              onChange={(e) => setHabitForm({ ...habitForm, frequency: e.target.value })}
            >
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays</option>
              <option value="weekends">Weekends</option>
              <option value="custom">Custom</option>
            </Select>
          </div>
          <Input
            label="Monthly target (days)"
            type="number"
            min="1"
            max="31"
            value={habitForm.targetPerMonth}
            onChange={(e) =>
              setHabitForm({ ...habitForm, targetPerMonth: Number(e.target.value) })
            }
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setHabitModal(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingHabit ? 'Save' : 'Create Habit'}</Button>
          </div>
        </form>
      </Modal>

      {/* Add Daily Requirement Modal */}
      <Modal
        open={reqModal}
        onClose={() => setReqModal(false)}
        title="Add Daily Requirement"
      >
        <form onSubmit={handleCreateReq} className="space-y-4">
          <Input
            label="Name"
            required
            value={reqForm.name}
            onChange={(e) => setReqForm({ ...reqForm, name: e.target.value })}
            placeholder="e.g., Water intake"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Target value"
              type="number"
              min="0.5"
              step="0.5"
              required
              value={reqForm.targetValue}
              onChange={(e) => setReqForm({ ...reqForm, targetValue: Number(e.target.value) })}
            />
            <Input
              label="Unit"
              value={reqForm.unit}
              onChange={(e) => setReqForm({ ...reqForm, unit: e.target.value })}
              placeholder="glasses, hrs, mins"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setReqModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Add</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
