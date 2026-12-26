import { useCallback, useEffect, useMemo, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import { Plus, Search, Trash2 } from 'lucide-react';
import { Button, Card, Input, Modal, Select, Textarea } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { toDateKey } from '../lib/dateUtils';

const CATEGORIES = ['All', 'Academic', 'Career', 'Fitness', 'Personal', 'Financial', 'General'];

export function CalendarPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Personal',
    startDate: toDateKey(),
    endDate: toDateKey(),
    startTime: '09:00',
    endTime: '10:00',
    allDay: false,
    priority: 'Medium',
    reminderMinutesBefore: user?.preferences?.calendar?.defaultReminderMinutes ?? 15,
    recurrence: 'none',
    completed: false,
  });

  const loadEvents = useCallback(async () => {
    const params = new URLSearchParams();
    if (categoryFilter !== 'All') params.set('category', categoryFilter);
    if (search.trim()) params.set('search', search.trim());
    const res = await api.get(`/events?${params.toString()}`);
    setEvents(res.data.data || []);
  }, [categoryFilter, search]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const calendarEvents = useMemo(
    () =>
      events.map((ev) => ({
        id: ev._id,
        title: ev.completed ? `✓ ${ev.title}` : ev.title,
        start: ev.allDay || !ev.startTime ? ev.startDate : `${ev.startDate}T${ev.startTime}:00`,
        end:
          ev.allDay || !ev.endTime
            ? undefined
            : `${ev.endDate || ev.startDate}T${ev.endTime}:00`,
        allDay: Boolean(ev.allDay || !ev.startTime),
        backgroundColor: ev.completed ? '#94A3B8' : 'var(--dm-primary)',
        borderColor: ev.completed ? '#94A3B8' : 'var(--dm-primary)',
        extendedProps: ev,
      })),
    [events]
  );

  const openCreate = (dateStr = toDateKey()) => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      category: 'Personal',
      startDate: dateStr,
      endDate: dateStr,
      startTime: '09:00',
      endTime: '10:00',
      allDay: false,
      priority: 'Medium',
      reminderMinutesBefore: user?.preferences?.calendar?.defaultReminderMinutes ?? 15,
      recurrence: 'none',
      completed: false,
    });
    setModalOpen(true);
  };

  const openEdit = (ev) => {
    setEditing(ev);
    setForm({
      title: ev.title,
      description: ev.description || '',
      category: ev.category || 'Personal',
      startDate: ev.startDate,
      endDate: ev.endDate || ev.startDate,
      startTime: ev.startTime || '',
      endTime: ev.endTime || '',
      allDay: Boolean(ev.allDay),
      priority: ev.priority || 'Medium',
      reminderMinutesBefore:
        ev.reminderMinutesBefore === null || ev.reminderMinutesBefore === undefined
          ? ''
          : ev.reminderMinutesBefore,
      recurrence: ev.recurrence || 'none',
      completed: Boolean(ev.completed),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const payload = {
      ...form,
      reminderMinutesBefore:
        form.reminderMinutesBefore === '' ? null : Number(form.reminderMinutesBefore),
    };
    if (editing) {
      await api.patch(`/events/${editing._id}`, payload);
    } else {
      await api.post('/events', payload);
    }
    setModalOpen(false);
    await loadEvents();
  };

  const handleDelete = async () => {
    if (!editing) return;
    await api.delete(`/events/${editing._id}`);
    setModalOpen(false);
    await loadEvents();
  };

  const handleEventDrop = async (info) => {
    const ev = info.event.extendedProps;
    const newStart = info.event.start;
    if (!newStart) return;
    const dateKey = toDateKey(newStart);
    const timeStr = info.event.allDay
      ? ''
      : `${String(newStart.getHours()).padStart(2, '0')}:${String(newStart.getMinutes()).padStart(2, '0')}`;
    await api.patch(`/events/${ev._id}`, {
      startDate: dateKey,
      endDate: dateKey,
      startTime: timeStr,
      allDay: info.event.allDay,
    });
    await loadEvents();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-52">
            <Input
              leftIcon={Search}
              placeholder="Search events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 rounded-md border border-border bg-card px-2.5 text-xs text-text"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <Button size="sm" onClick={() => openCreate()}>
          <Plus className="h-3.5 w-3.5" />
          New Event
        </Button>
      </div>

      <Card className="p-4 overflow-x-auto">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
          initialView={user?.preferences?.calendar?.defaultView || 'dayGridMonth'}
          firstDay={user?.preferences?.calendar?.firstDayOfWeek ?? 0}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
          }}
          events={calendarEvents}
          editable
          selectable
          dateClick={(info) => openCreate(info.dateStr.slice(0, 10))}
          eventClick={(info) => openEdit(info.event.extendedProps)}
          eventDrop={handleEventDrop}
          height="auto"
        />
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Event' : 'Create Event'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Study session"
          />
          <Textarea
            label="Description"
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {CATEGORIES.filter((c) => c !== 'All').map((c) => (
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
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start date"
              type="date"
              required
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
            <Input
              label="End date"
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            />
          </div>
          {!form.allDay && (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start time"
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              />
              <Input
                label="End time"
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              />
            </div>
          )}
          <div className="flex items-center gap-4 text-xs text-text-secondary">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allDay}
                onChange={(e) => setForm({ ...form, allDay: e.target.checked })}
                className="accent-primary"
              />
              All day
            </label>
            {editing && (
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.completed}
                  onChange={(e) => setForm({ ...form, completed: e.target.checked })}
                  className="accent-primary"
                />
                Completed
              </label>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Recurrence"
              value={form.recurrence}
              onChange={(e) => setForm({ ...form, recurrence: e.target.value })}
            >
              <option value="none">None</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </Select>
            <Input
              label="Reminder (mins before)"
              type="number"
              min="0"
              value={form.reminderMinutesBefore}
              onChange={(e) =>
                setForm({ ...form, reminderMinutesBefore: e.target.value })
              }
              placeholder="15"
            />
          </div>
          <div className="flex items-center justify-between pt-2">
            <div>
              {editing && (
                <Button type="button" variant="danger" size="sm" onClick={handleDelete}>
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? 'Save Changes' : 'Create Event'}</Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
