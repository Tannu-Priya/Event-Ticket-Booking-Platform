import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, DollarSign, MapPin, Sparkles, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { BookingItem } from '../types';
import { formatCurrency, getCategoryMeta } from '../utils/eventPresentation';

/**
 * Generates a deterministic decorative QR-style visual matrix from booking ID + eventCode.
 * Visual pass motif only (not a live cryptographic scanner).
 */
function PassCodeVisual({ seed }: { seed: string }) {
  const cells = Array.from({ length: 25 }, (_, i) => {
    const code = seed.charCodeAt(i % seed.length) + i * 7;
    const isCorner =
      i === 0 || i === 4 || i === 20 || i === 24 || i === 6 || i === 8 || i === 16 || i === 18;
    return isCorner || code % 2 === 0;
  });

  return (
    <div
      aria-label="Digital pass visual graphic"
      className="grid h-16 w-16 grid-cols-5 gap-0.5 rounded-xl border border-white/15 bg-[#070811] p-1.5"
    >
      {cells.map((active, idx) => (
        <span
          key={idx}
          className={`rounded-[2px] ${active ? 'bg-cyan-300/90' : 'bg-white/10'}`}
        />
      ))}
    </div>
  );
}

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getMyBookings();
      setBookings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId: number) => {
    setCancellingId(bookingId);
    setError(null);
    try {
      await api.cancelBooking(bookingId);
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  const stats = useMemo(() => {
    const now = Date.now();
    const confirmed = bookings.filter((b) => b.status === 'confirmed');
    const upcoming = confirmed.filter((b) => new Date(b.eventDateTime).getTime() > now);
    const totalPaid = confirmed.reduce((sum, b) => sum + b.totalPrice, 0);
    return {
      total: bookings.length,
      upcoming: upcoming.length,
      totalPaid,
      cancelled: bookings.length - confirmed.length,
    };
  }, [bookings]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
            Digital Pass Vault
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Review your digital passes or cancel confirmed reservations before showtime
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/10"
        >
          <Sparkles className="h-4 w-4 text-cyan-300" />
          Browse More Events
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-slate-400">Total Bookings</p>
          <p className="mt-2 font-display text-3xl font-bold text-white">{stats.total}</p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-slate-400">Upcoming Events</p>
          <p className="mt-2 font-display text-3xl font-bold text-cyan-300">{stats.upcoming}</p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-slate-400">Active Spend</p>
          <p className="mt-2 flex items-center gap-1 font-display text-3xl font-bold text-emerald-300">
            <DollarSign className="h-5 w-5" />
            {stats.totalPaid.toFixed(2)}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <p className="text-xs uppercase tracking-wider text-slate-400">Cancelled</p>
          <p className="mt-2 font-display text-3xl font-bold text-rose-300">{stats.cancelled}</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="glass-card h-36 animate-pulse rounded-3xl" />
          <div className="glass-card h-36 animate-pulse rounded-3xl" />
        </div>
      ) : bookings.length === 0 ? (
        <div className="glass-card rounded-3xl border border-dashed border-white/15 py-16 text-center">
          <Ticket className="mx-auto h-8 w-8 text-violet-400" />
          <p className="mt-3 font-display text-lg font-semibold text-white">
            No passes in your vault yet
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Explore upcoming events to book your first digital ticket.
          </p>
          <Link
            to="/events"
            className="mt-5 inline-block rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white"
          >
            Explore Events
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((booking, idx) => {
            const eventStarted = new Date(booking.eventDateTime).getTime() <= Date.now();
            const canCancel = booking.status === 'confirmed' && !eventStarted;
            const meta = getCategoryMeta(booking.category);

            return (
              <motion.div
                key={booking.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
                className="glass-card relative flex flex-col justify-between gap-6 overflow-hidden rounded-3xl p-6 sm:flex-row sm:items-center"
              >
                {/* Left Digital Pass Info */}
                <div className="flex flex-1 items-start gap-4">
                  <div className="hidden sm:block">
                    <PassCodeVisual seed={`${booking.id}-${booking.eventCode}`} />
                  </div>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}>
                        {meta.shortLabel}
                      </span>
                      <span className="rounded-md bg-white/5 px-2 py-0.5 font-mono text-xs text-slate-300">
                        {booking.eventCode}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          booking.status === 'confirmed'
                            ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30'
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>

                    <h2 className="font-display text-xl font-bold text-white">
                      {booking.eventName}
                    </h2>

                    <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-violet-400" />
                        {booking.venue}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-cyan-400" />
                        {new Date(booking.eventDateTime).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Ticket className="h-4 w-4 text-purple-400" />
                        {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Booked on {new Date(booking.bookingDateTime).toLocaleString()} • Pass #
                      {booking.id}
                    </p>
                  </div>
                </div>

                {/* Tear-off Divider + Amount & Action */}
                <div className="flex items-center justify-between gap-4 border-t border-dashed border-white/15 pt-4 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs uppercase tracking-wider text-slate-400">Total Paid</p>
                    <p className="font-display text-2xl font-bold tabular-nums text-white">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </main>
  );
}
