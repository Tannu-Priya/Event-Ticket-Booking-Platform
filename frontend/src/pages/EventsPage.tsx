import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Lock,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookingModal } from '../components/BookingModal';
import { EventCard } from '../components/EventCard';
import { SkeletonCard } from '../components/ui/SkeletonCard';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { EventItem } from '../types';
import { EVENT_CATEGORIES, formatCurrency, getCategoryMeta } from '../utils/eventPresentation';

export function EventsPage() {
  const { token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get('category') || '';

  const [events, setEvents] = useState<EventItem[]>([]);
  const [allUpcoming, setAllUpcoming] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [featuredIndex, setFeaturedIndex] = useState(0);

  const [q, setQ] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadEvents = useCallback(
    async (activeCategory = category) => {
      if (!token) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const upcoming = await api.getEvents();
        setAllUpcoming(upcoming);

        const hasFilters =
          q || venue || activeCategory || minPrice || maxPrice || startDate || endDate;

        const filtered = hasFilters
          ? await api.searchEvents({
              q,
              venue,
              category: activeCategory,
              minPrice,
              maxPrice,
              startDate: startDate ? new Date(startDate).toISOString() : undefined,
              endDate: endDate ? new Date(endDate).toISOString() : undefined,
            })
          : upcoming;

        setEvents(filtered);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load events');
      } finally {
        setLoading(false);
      }
    },
    [token, q, venue, category, minPrice, maxPrice, startDate, endDate]
  );

  useEffect(() => {
    loadEvents(initialCategory);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await loadEvents(category);
  };

  const handleCategoryPill = async (nextCat: string) => {
    setCategory(nextCat);
    if (nextCat) {
      setSearchParams({ category: nextCat });
    } else {
      setSearchParams({});
    }
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const hasOtherFilters = q || venue || minPrice || maxPrice || startDate || endDate;
      const data =
        nextCat || hasOtherFilters
          ? await api.searchEvents({
              q,
              venue,
              category: nextCat,
              minPrice,
              maxPrice,
              startDate: startDate ? new Date(startDate).toISOString() : undefined,
              endDate: endDate ? new Date(endDate).toISOString() : undefined,
            })
          : await api.getEvents();
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Filter failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setQ('');
    setVenue('');
    setCategory('');
    setMinPrice('');
    setMaxPrice('');
    setStartDate('');
    setEndDate('');
    setSearchParams({});
    if (!token) return;
    setLoading(true);
    try {
      const data = await api.getEvents();
      setAllUpcoming(data);
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reload events');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmBooking = async (eventId: number, tickets: number) => {
    await api.bookTickets(eventId, tickets);
    setToast(`Successfully booked ${tickets} ticket${tickets > 1 ? 's' : ''}!`);
    setTimeout(() => setToast(null), 4000);
    await loadEvents(category);
  };

  const featuredEvents = useMemo(() => allUpcoming.slice(0, 4), [allUpcoming]);
  const currentFeatured = featuredEvents[featuredIndex % Math.max(featuredEvents.length, 1)];
  const trendingEvents = useMemo(() => allUpcoming.slice(0, 3), [allUpcoming]);

  if (!token) {
    return (
      <main className="mx-auto flex min-h-[75vh] max-w-4xl items-center justify-center px-4 py-16">
        <div className="glass-card w-full rounded-3xl p-8 text-center sm:p-12">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15 ring-1 ring-violet-400/30">
            <Lock className="h-6 w-6 text-cyan-300" />
          </div>
          <h1 className="font-display text-3xl font-bold text-white">
            Sign in to Explore Live Events
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm text-slate-300">
            EVENTRA protects live ticket inventory and real-time seat reservations with JWT
            authentication. Sign in (or use one-click Demo credentials) to discover and book
            upcoming events.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/login"
              className="rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 hover:brightness-110"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-full border border-white/15 bg-white/5 px-7 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              Create Account
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
            Live Event Discovery
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Browse live concerts, conferences, sports, and theatre with real-time seat inventory
          </p>
        </div>
      </div>

      {/* Featured Events Carousel */}
      {!loading && currentFeatured && (
        <section aria-label="Featured events" className="mb-10">
          <div className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-8">
            <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl" />
            <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/20 px-3 py-1 text-xs font-semibold text-violet-200 ring-1 ring-violet-400/30">
                    <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                    Featured Spotlight
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    {currentFeatured.eventCode}
                  </span>
                </div>
                <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
                  {currentFeatured.name}
                </h2>
                <p className="mt-2 text-sm text-slate-300">
                  {currentFeatured.venue} •{' '}
                  {new Date(currentFeatured.dateTime).toLocaleString()} •{' '}
                  <span className="font-semibold text-emerald-300">
                    {currentFeatured.seatsAvailable} seats available
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="mr-2 text-left sm:text-right">
                  <p className="text-xs uppercase text-slate-400">From</p>
                  <p className="font-display text-2xl font-bold text-white">
                    {formatCurrency(currentFeatured.ticketPrice)}
                  </p>
                </div>
                <Link
                  to={`/events/${currentFeatured.id}`}
                  state={{ event: currentFeatured }}
                  className="rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                >
                  View Details
                </Link>
                <button
                  type="button"
                  disabled={currentFeatured.seatsAvailable <= 0}
                  onClick={() => setSelectedEvent(currentFeatured)}
                  className="rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:brightness-110 disabled:opacity-50"
                >
                  Book Now
                </button>
                {featuredEvents.length > 1 && (
                  <div className="flex items-center gap-1.5 pl-1">
                    <button
                      type="button"
                      aria-label="Previous featured event"
                      onClick={() =>
                        setFeaturedIndex(
                          (prev) => (prev - 1 + featuredEvents.length) % featuredEvents.length
                        )
                      }
                      className="rounded-full border border-white/10 bg-white/5 p-2 text-slate-300 hover:text-white"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next featured event"
                      onClick={() =>
                        setFeaturedIndex((prev) => (prev + 1) % featuredEvents.length)
                      }
                      className="rounded-full border border-white/10 bg-white/5 p-2 text-slate-300 hover:text-white"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Popular Category Pills */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleCategoryPill('')}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
            category === ''
              ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-md shadow-violet-600/25'
              : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          All Categories
        </button>
        {EVENT_CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => handleCategoryPill(cat.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              category.toLowerCase() === cat.key
                ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-md shadow-violet-600/25'
                : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Search & Filter Panel */}
      <form
        onSubmit={handleSearch}
        className="glass-card mb-10 rounded-3xl p-5 shadow-xl"
      >
        <div className="mb-3.5 flex items-center gap-2 text-sm font-medium text-slate-200">
          <SlidersHorizontal className="h-4 w-4 text-cyan-300" />
          <span>Search & Filter Events</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            placeholder="Search name or code..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#070811] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <input
            type="text"
            placeholder="Location / Venue..."
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#070811] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <select
            aria-label="Category filter"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#070811] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
          >
            <option value="">All Categories</option>
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat.key} value={cat.key}>
                {cat.label}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              placeholder="Min $"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-1/2 rounded-xl border border-white/10 bg-[#070811] px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            <input
              type="number"
              min="0"
              placeholder="Max $"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-1/2 rounded-xl border border-white/10 bg-[#070811] px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="flex flex-col">
            <label htmlFor="filter-start-date" className="mb-1 text-xs text-slate-400">
              From date
            </label>
            <input
              id="filter-start-date"
              type="datetime-local"
              aria-label="From date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#070811] px-3.5 py-2 text-sm text-slate-300 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="flex flex-col">
            <label htmlFor="filter-end-date" className="mb-1 text-xs text-slate-400">
              To date
            </label>
            <input
              id="filter-end-date"
              type="datetime-local"
              aria-label="To date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#070811] px-3.5 py-2 text-sm text-slate-300 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 self-end rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-600/20 hover:brightness-110"
          >
            <Search className="h-4 w-4" />
            <span>Apply Filters</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-2 self-end rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </button>
        </div>
      </form>

      {toast && (
        <div className="mb-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300">
          {toast}
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Trending Strip (when unfiltered) */}
      {!loading && trendingEvents.length > 0 && !category && !q && !venue && (
        <section className="mb-10">
          <div className="mb-4 flex items-center gap-2">
            <Flame className="h-4 w-4 text-fuchsia-400" />
            <h2 className="font-display text-lg font-bold text-white">Trending Upcoming</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {trendingEvents.map((ev) => {
              const meta = getCategoryMeta(ev.category);
              return (
                <Link
                  key={`trend-${ev.id}`}
                  to={`/events/${ev.id}`}
                  state={{ event: ev }}
                  className="glass-panel flex items-center justify-between rounded-2xl p-4 transition hover:border-violet-400/40"
                >
                  <div className="min-w-0 pr-3">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}>
                      {meta.shortLabel}
                    </span>
                    <p className="mt-1 truncate font-display text-sm font-bold text-white">
                      {ev.name}
                    </p>
                    <p className="truncate text-xs text-slate-400">{ev.venue}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-display text-sm font-bold text-cyan-300">
                      {formatCurrency(ev.ticketPrice)}
                    </p>
                    <p className="text-[11px] text-slate-400">{ev.seatsAvailable} left</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Event Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : events.length === 0 ? (
        <div className="glass-card rounded-3xl border border-dashed border-white/15 py-16 text-center text-slate-400">
          No upcoming events match your criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event, idx) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.3) }}
            >
              <EventCard event={event} onBook={setSelectedEvent} />
            </motion.div>
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </main>
  );
}
