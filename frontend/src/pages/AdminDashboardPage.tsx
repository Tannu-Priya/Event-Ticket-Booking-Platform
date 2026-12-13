import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  DollarSign,
  Pencil,
  Plus,
  PlusCircle,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import { EventItem, EventPayload } from '../types';
import { EVENT_CATEGORIES, formatCurrency, getCategoryMeta } from '../utils/eventPresentation';

const EMPTY_FORM = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '50',
  seatsAvailable: '100',
};

function toLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function AdminDashboardPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<number, string>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getEvents(true);
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload: EventPayload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    try {
      if (editingId !== null) {
        const updated = await api.updateEvent(editingId, payload);
        setEvents((prev) => prev.map((ev) => (ev.id === editingId ? updated : ev)));
        setEditingId(null);
        showNotice(`Updated "${updated.name}"`);
      } else {
        const created = await api.createEvent(payload);
        setEvents((prev) => [...prev, created]);
        showNotice(`Created "${created.name}"`);
      }
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    }
  };

  const startEdit = (event: EventItem) => {
    setEditingId(event.id);
    setError(null);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toLocalDateTimeInput(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
  };

  const handleDelete = async (id: number, name: string) => {
    setError(null);
    try {
      await api.deleteEvent(id);
      setEvents((prev) => prev.filter((ev) => ev.id !== id));
      showNotice(`Deleted "${name}"`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event');
    }
  };

  const handleAddSeats = async (id: number) => {
    const seats = Number(seatInputs[id] || 0);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Seats to add must be a whole number of at least 1');
      return;
    }
    setError(null);
    try {
      const updated = await api.addSeats(id, seats);
      setEvents((prev) => prev.map((ev) => (ev.id === id ? updated : ev)));
      setSeatInputs((prev) => ({ ...prev, [id]: '' }));
      showNotice(`Added ${seats} seats to "${updated.name}"`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    }
  };

  const analytics = useMemo(() => {
    const now = Date.now();
    const upcomingCount = events.filter((e) => new Date(e.dateTime).getTime() > now).length;
    const totalSeats = events.reduce((sum, e) => sum + e.seatsAvailable, 0);
    const inventoryValue = events.reduce((sum, e) => sum + e.seatsAvailable * e.ticketPrice, 0);
    const avgPrice =
      events.length > 0
        ? events.reduce((sum, e) => sum + e.ticketPrice, 0) / events.length
        : 0;

    const byCategory = EVENT_CATEGORIES.map((cat) => {
      const count = events.filter((e) => e.category.toLowerCase() === cat.key).length;
      return { ...cat, count };
    }).filter((c) => c.count > 0);

    const maxSeats = Math.max(...events.map((e) => e.seatsAvailable), 1);

    return {
      totalEvents: events.length,
      upcomingCount,
      totalSeats,
      inventoryValue,
      avgPrice,
      byCategory,
      maxSeats,
    };
  }, [events]);

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      const matchesCategory =
        !categoryFilter || e.category.toLowerCase() === categoryFilter.toLowerCase();
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q) ||
        e.eventCode.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [events, categoryFilter, searchTerm]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
          Operations Console
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Admin Event Management
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage events, seat allocations, and live inventory analytics
        </p>
      </div>

      {/* Real-Data KPI Cards */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Total Events</span>
            <Calendar className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-white">
            {analytics.totalEvents}
          </p>
          <p className="mt-1 text-xs text-cyan-300">{analytics.upcomingCount} upcoming</p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Available Seats</span>
            <Users className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-300">
            {analytics.totalSeats}
          </p>
          <p className="mt-1 text-xs text-slate-400">Across all listed events</p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Remaining Inventory</span>
            <DollarSign className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-white">
            {formatCurrency(analytics.inventoryValue)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Seat value available</p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Avg. Ticket Price</span>
            <BarChart3 className="h-4 w-4 text-fuchsia-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-violet-300">
            {formatCurrency(analytics.avgPrice)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Mean price across catalog</p>
        </div>
      </div>

      {/* Live Inventory Charts */}
      {events.length > 0 && (
        <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="glass-card rounded-3xl p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-base font-bold text-white">
              <BarChart3 className="h-4 w-4 text-cyan-300" />
              Available Seats by Event
            </h2>
            <div className="space-y-3">
              {events.slice(0, 6).map((ev) => {
                const widthPct = Math.max(6, Math.round((ev.seatsAvailable / analytics.maxSeats) * 100));
                return (
                  <div key={`chart-${ev.id}`}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="truncate pr-2 text-slate-200">{ev.name}</span>
                      <span className="font-mono text-cyan-300">{ev.seatsAvailable} seats</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/5">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-card rounded-3xl p-6">
            <h2 className="mb-4 font-display text-base font-bold text-white">
              Catalog Breakdown by Category
            </h2>
            <div className="space-y-3">
              {analytics.byCategory.map((cat) => {
                const pct = Math.round((cat.count / Math.max(analytics.totalEvents, 1)) * 100);
                return (
                  <div key={cat.key}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-slate-200">{cat.label}</span>
                      <span className="font-mono text-slate-400">
                        {cat.count} event{cat.count > 1 ? 's' : ''} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/5">
                      <div
                        style={{ width: `${pct}%`, backgroundColor: cat.accentHex }}
                        className="h-full rounded-full opacity-85"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="mb-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {notice}
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Create / Edit Form */}
        <section className="glass-card rounded-3xl p-6 shadow-xl lg:col-span-1">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-white">
            <PlusCircle className="h-5 w-5 text-cyan-300" />
            <span>{editingId !== null ? 'Edit Event' : 'Add New Event'}</span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="evt-code" className="block text-xs font-medium text-slate-300">
                Event Code
              </label>
              <input
                id="evt-code"
                type="text"
                required
                value={form.eventCode}
                onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
                placeholder="CON-2026-01"
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070811] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="evt-name" className="block text-xs font-medium text-slate-300">
                Event Name
              </label>
              <input
                id="evt-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Neon Skyline Concert"
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070811] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="evt-venue" className="block text-xs font-medium text-slate-300">
                Venue
              </label>
              <input
                id="evt-venue"
                type="text"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="Grand Arena"
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070811] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="evt-category" className="block text-xs font-medium text-slate-300">
                Category
              </label>
              <select
                id="evt-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070811] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="evt-datetime" className="block text-xs font-medium text-slate-300">
                Date & Time
              </label>
              <input
                id="evt-datetime"
                type="datetime-local"
                required
                value={form.dateTime}
                onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#070811] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="evt-price" className="block text-xs font-medium text-slate-300">
                  Ticket Price ($)
                </label>
                <input
                  id="evt-price"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.ticketPrice}
                  onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070811] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="evt-seats" className="block text-xs font-medium text-slate-300">
                  Available Seats
                </label>
                <input
                  id="evt-seats"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.seatsAvailable}
                  onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#070811] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 hover:brightness-110"
              >
                {editingId !== null ? 'Save Changes' : 'Create Event'}
              </button>
              {editingId !== null && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Events Management List */}
        <section className="space-y-4 lg:col-span-2">
          {/* Search & Filter Bar */}
          <div className="glass-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Filter events by name, code, or venue..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#070811] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <select
              aria-label="Filter admin events by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#070811] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="">All Categories</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="py-12 text-center text-slate-400">Loading events...</div>
          ) : filteredEvents.length === 0 ? (
            <div className="glass-card rounded-3xl border border-dashed border-white/15 py-12 text-center text-slate-400">
              No events match your search. Use the form to create a new event.
            </div>
          ) : (
            filteredEvents.map((event) => {
              const meta = getCategoryMeta(event.category);
              return (
                <div
                  key={event.id}
                  className="glass-card rounded-2xl p-5 shadow-lg transition hover:border-violet-400/30"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-white/5 px-2 py-0.5 font-mono text-xs text-cyan-300">
                          {event.eventCode}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}>
                          {meta.shortLabel}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                        {event.name}
                      </h3>
                      <p className="text-sm text-slate-400">
                        {event.venue} • {new Date(event.dateTime).toLocaleString()}
                      </p>
                      <p className="mt-1 text-sm text-slate-300">
                        <span className="font-semibold text-white">
                          {formatCurrency(event.ticketPrice)}
                        </span>{' '}
                        •{' '}
                        <span className="text-emerald-300">
                          {event.seatsAvailable} seats available
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#070811] p-1">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          placeholder="+Seats"
                          aria-label={`Add seats for ${event.name}`}
                          value={seatInputs[event.id] || ''}
                          onChange={(e) =>
                            setSeatInputs((prev) => ({ ...prev, [event.id]: e.target.value }))
                          }
                          className="w-20 bg-transparent px-2 py-1 text-xs text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSeats(event.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/90 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => startEdit(event)}
                        className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(event.id, event.name)}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </section>
      </div>
    </main>
  );
}
