import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  Check,
  CheckCircle2,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  X,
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
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { toDateKey } from '../lib/dateUtils';
import { cn } from '../lib/utils';

const BASE_CATEGORIES = ['Academic', 'Career', 'Fitness', 'Personal', 'Financial', 'Custom'];

export function GoalsPage() {
  const { user, refreshUser } = useAuth();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('Active');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [detailGoal, setDetailGoal] = useState(null);
  const [detailTasks, setDetailTasks] = useState([]);
  const [newMilestone, setNewMilestone] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [customCatName, setCustomCatName] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Personal',
    startDate: toDateKey(),
    deadline: '',
    priority: 'Medium',
    progress: 0,
  });

  const allCategories = Array.from(
    new Set([...BASE_CATEGORIES, ...(user?.customCategories || [])])
  );

  const loadGoals = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (categoryFilter !== 'All') params.set('category', categoryFilter);
      const res = await api.get(`/goals?${params.toString()}`);
      setGoals(res.data.data || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const openCreate = () => {
    setEditingGoal(null);
    setForm({
      title: '',
      description: '',
      category: 'Personal',
      startDate: toDateKey(),
      deadline: '',
      priority: 'Medium',
      progress: 0,
    });
    setModalOpen(true);
  };

  const openEdit = (goal) => {
    setEditingGoal(goal);
    setForm({
      title: goal.title,
      description: goal.description || '',
      category: goal.category || 'Personal',
      startDate: goal.startDate || '',
      deadline: goal.deadline || '',
      priority: goal.priority || 'Medium',
      progress: goal.progress || 0,
    });
    setModalOpen(true);
  };

  const openDetails = async (goal) => {
    const res = await api.get(`/goals/${goal._id}`);
    setDetailGoal(res.data.data.goal);
    setDetailTasks(res.data.data.linkedTasks || []);
  };

  const handleSaveGoal = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editingGoal) {
      await api.patch(`/goals/${editingGoal._id}`, form);
    } else {
      await api.post('/goals', form);
    }
    setModalOpen(false);
    await loadGoals();
  };

  const handleStatusChange = async (goal, nextStatus) => {
    await api.patch(`/goals/${goal._id}`, { status: nextStatus });
    if (detailGoal?._id === goal._id) setDetailGoal(null);
    await loadGoals();
  };

  const handleDeleteGoal = async (id) => {
    await api.delete(`/goals/${id}`);
    if (detailGoal?._id === id) setDetailGoal(null);
    await loadGoals();
  };

  const handleAddMilestone = async (e) => {
    e.preventDefault();
    if (!detailGoal || !newMilestone.trim()) return;
    const updated = [
      ...(detailGoal.milestones || []),
      { title: newMilestone.trim(), completed: false },
    ];
    const res = await api.patch(`/goals/${detailGoal._id}`, { milestones: updated });
    setDetailGoal(res.data.data);
    setNewMilestone('');
    await loadGoals();
  };

  const handleToggleMilestone = async (idx) => {
    if (!detailGoal) return;
    const updated = detailGoal.milestones.map((m, i) =>
      i === idx ? { ...m, completed: !m.completed } : m
    );
    const done = updated.filter((m) => m.completed).length;
    const progress = updated.length > 0 ? Math.round((done / updated.length) * 100) : detailGoal.progress;
    const res = await api.patch(`/goals/${detailGoal._id}`, {
      milestones: updated,
      progress,
    });
    setDetailGoal(res.data.data);
    await loadGoals();
  };

  const handleLinkTask = async (e) => {
    e.preventDefault();
    if (!detailGoal || !newTaskTitle.trim()) return;
    await api.post('/tasks', {
      title: newTaskTitle.trim(),
      dueDate: toDateKey(),
      priority: detailGoal.priority,
      goalId: detailGoal._id,
    });
    setNewTaskTitle('');
    await openDetails(detailGoal);
  };

  const handleAddCustomCategory = async () => {
    const name = customCatName.trim();
    if (!name) return;
    await api.post('/goals/categories', { name });
    setCustomCatName('');
    setForm((prev) => ({ ...prev, category: name }));
    await refreshUser();
  };

  return (
    <div className="space-y-5">
      {/* Filters & actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['Active', 'Completed', 'Archived'].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                statusFilter === status
                  ? 'bg-primary-soft text-primary'
                  : 'border border-border bg-card text-text-secondary hover:bg-surface hover:text-text'
              )}
            >
              {status}
            </button>
          ))}

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-text"
          >
            <option value="All">All categories</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <Button size="sm" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" />
          New Goal
        </Button>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-text-secondary">Loading goals...</p>
      ) : goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title={`No ${statusFilter.toLowerCase()} goals`}
          description="Create a personalized goal with milestones and linked daily tasks."
          action={<Button size="sm" onClick={openCreate}>Create Goal</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {goals.map((goal) => {
            const mDone = (goal.milestones || []).filter((m) => m.completed).length;
            const mTotal = (goal.milestones || []).length;
            return (
              <Card key={goal._id} className="flex flex-col p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => openDetails(goal)}
                    className="flex items-center gap-3 min-w-0 text-left"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface text-primary">
                      <Target className="h-4 w-4" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-text hover:text-primary">
                        {goal.title}
                      </h3>
                      {goal.deadline && (
                        <p className="text-[11px] text-text-muted">Due {goal.deadline}</p>
                      )}
                    </div>
                  </button>
                  <Badge
                    variant={
                      goal.priority === 'High'
                        ? 'danger'
                        : goal.priority === 'Medium'
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {goal.priority}
                  </Badge>
                </div>

                {goal.description && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-text-secondary">
                    {goal.description}
                  </p>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-text-secondary">
                    <span>
                      {mTotal > 0 ? `${mDone} / ${mTotal} milestones` : 'Progress'}
                    </span>
                    <span className="font-medium text-text tabular-nums">{goal.progress}%</span>
                  </div>
                  <ProgressBar value={goal.progress} />
                </div>

                <div className="flex items-center justify-between border-t border-border/70 pt-3">
                  <Badge variant="primary">{goal.category}</Badge>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openDetails(goal)}>
                      Details
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(goal)}>
                      Edit
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGoal ? 'Edit Goal' : 'Create New Goal'}
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <Input
            label="Goal title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Complete Python Course"
          />
          <Textarea
            label="Description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </Select>
          </div>
          <div className="flex items-end gap-2">
            <Input
              label="Add custom category"
              value={customCatName}
              onChange={(e) => setCustomCatName(e.target.value)}
              placeholder="e.g., Music"
            />
            <Button type="button" variant="secondary" size="md" onClick={handleAddCustomCategory}>
              Add
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start date"
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
            <Input
              label="Deadline"
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-text-secondary">
              Progress: {form.progress}%
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={form.progress}
              onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
              className="w-full accent-primary"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingGoal ? 'Save Changes' : 'Create Goal'}</Button>
          </div>
        </form>
      </Modal>

      {/* Goal Detail Side Panel Modal */}
      {detailGoal && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-[#101827]/40"
            onClick={() => setDetailGoal(null)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-popover">
            <div className="flex items-start justify-between border-b border-border px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-text">{detailGoal.title}</h2>
                <div className="mt-1 flex items-center gap-2">
                  <Badge variant="primary">{detailGoal.category}</Badge>
                  <Badge variant="neutral">{detailGoal.status}</Badge>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailGoal(null)}
                className="rounded-md p-1 text-text-muted hover:bg-surface hover:text-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {detailGoal.description && (
                <p className="text-xs leading-relaxed text-text-secondary">
                  {detailGoal.description}
                </p>
              )}

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-text-secondary">
                  <span>Overall Progress</span>
                  <span className="font-semibold text-text">{detailGoal.progress}%</span>
                </div>
                <ProgressBar value={detailGoal.progress} height="h-2" />
              </div>

              {/* Milestones Checklist */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                  Milestones
                </h3>
                <ul className="space-y-1.5">
                  {(detailGoal.milestones || []).map((m, idx) => (
                    <li
                      key={m._id || idx}
                      className="flex items-center gap-2.5 rounded-md border border-border/70 bg-bg px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleMilestone(idx)}
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                          m.completed
                            ? 'border-primary bg-primary text-white'
                            : 'border-border-strong'
                        )}
                      >
                        {m.completed && <Check className="h-3 w-3" strokeWidth={3} />}
                      </button>
                      <span
                        className={cn(
                          'text-xs',
                          m.completed ? 'line-through text-text-muted' : 'text-text'
                        )}
                      >
                        {m.title}
                      </span>
                    </li>
                  ))}
                </ul>
                <form onSubmit={handleAddMilestone} className="flex gap-2">
                  <input
                    value={newMilestone}
                    onChange={(e) => setNewMilestone(e.target.value)}
                    placeholder="Add milestone..."
                    className="h-8 flex-1 rounded-md border border-border bg-bg px-2.5 text-xs text-text focus:border-accent focus:outline-none"
                  />
                  <Button type="submit" size="sm" variant="secondary">
                    Add
                  </Button>
                </form>
              </div>

              {/* Linked Tasks */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                  Linked Tasks
                </h3>
                <ul className="space-y-1.5">
                  {detailTasks.map((t) => (
                    <li
                      key={t._id}
                      className="flex items-center justify-between rounded-md border border-border/70 bg-bg px-3 py-2 text-xs"
                    >
                      <span className={t.completed ? 'line-through text-text-muted' : 'text-text'}>
                        {t.title}
                      </span>
                      <span className="text-[11px] text-text-muted">{t.dueDate}</span>
                    </li>
                  ))}
                </ul>
                <form onSubmit={handleLinkTask} className="flex gap-2">
                  <input
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Link a task to this goal..."
                    className="h-8 flex-1 rounded-md border border-border bg-bg px-2.5 text-xs text-text focus:border-accent focus:outline-none"
                  />
                  <Button type="submit" size="sm" variant="secondary">
                    Link
                  </Button>
                </form>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3">
              <div className="flex items-center gap-2">
                {detailGoal.status === 'Active' && (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleStatusChange(detailGoal, 'Completed')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Complete
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleStatusChange(detailGoal, 'Archived')}
                    >
                      <Archive className="h-3.5 w-3.5" />
                      Archive
                    </Button>
                  </>
                )}
                {detailGoal.status !== 'Active' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleStatusChange(detailGoal, 'Active')}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore
                  </Button>
                )}
              </div>
              <Button
                size="sm"
                variant="danger"
                onClick={() => handleDeleteGoal(detailGoal._id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
