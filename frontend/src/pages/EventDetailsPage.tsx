import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  Tag,
  Ticket,
  Users,
} from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { BookingModal } from '../components/BookingModal';
import { EventCoverVisual } from '../components/ui/EventCoverVisual';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { EventItem } from '../types';
import {
  buildEventDescription,
  formatCurrency,
  getCategoryMeta,
} from '../utils/eventPresentation';

export function EventDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const { token } = useAuth();

  const stateEvent = (location.state as { event?: EventItem } | null)?.event;
  const [event, setEvent] = useState<EventItem | null>(stateEvent || null);
  const [loading, setLoading] = useState(!stateEvent && Boolean(token));
  const [error, setError] = useState<string | null>(null);
  const [tickets, setTickets] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadEvent = useCallback(async () => {
    if (!token || !id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await api.getEvents(true);
      const found = list.find((item) => item.id === Number(id));
      if (!found) {
        setError('Event not found');
      } else {
        setEvent(found);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load event details');
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleConfirmBooking = async (eventId: number, ticketCount: number) => {
    await api.bookTickets(eventId, ticketCount);
    setSuccessMsg(
      `Confirmed! Reserved ${ticketCount} ticket${ticketCount > 1 ? 's' : ''} for ${event?.name}.`
    );
    await loadEvent();
  };

  if (!token) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="glass-card rounded-3xl p-8">
          <h1 className="font-display text-2xl font-bold text-white">Sign in to view event details</h1>
          <p className="mt-2 text-sm text-slate-400">
            Authentication is required to view live seat inventory and book tickets.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-block rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white"
          >
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12">
        <div className="glass-card h-80 animate-pulse rounded-3xl" />
      </main>
    );
  }

  if (error || !event) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="glass-card rounded-3xl p-8">
          <p className="text-rose-300">{error || 'Event not found'}</p>
          <Link
            to="/events"
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 px-5 py-2 text-sm text-white hover:bg-white/5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Link>
        </div>
      </main>
    );
  }

  const meta = getCategoryMeta(event.category);
  const hasStarted = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut;
  const totalPrice = formatCurrency(event.ticketPrice * tickets);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link
        to="/events"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-cyan-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore Events
      </Link>

      {/* Cinematic Banner */}
      <div className="glass-card relative overflow-hidden rounded-3xl">
        <div className="relative h-64 w-full sm:h-80">
          <EventCoverVisual
            category={event.category}
            eventCode={event.eventCode}
            className="h-full w-full"
          />
          <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#090b15] via-[#090b15]/50 to-transparent p-6 sm:p-10">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}>
                {meta.label}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/50 px-3 py-1 font-mono text-xs text-cyan-300">
                <Tag className="h-3.5 w-3.5" />
                {event.eventCode}
              </span>
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-5xl">
              {event.name}
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 p-6 sm:p-10 lg:grid-cols-12">
          {/* Event Information */}
          <div className="space-y-6 lg:col-span-7">
            <div>
              <h2 className="font-display text-lg font-bold text-white">About This Experience</h2>
              <p className="mt-2 leading-relaxed text-slate-300">
                {buildEventDescription(event)}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="glass-panel rounded-2xl p-4">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-400">
                  <MapPin className="h-4 w-4 text-violet-400" />
                  Venue & Location
                </p>
                <p className="mt-1.5 font-medium text-white">{event.venue}</p>
              </div>

              <div className="glass-panel rounded-2xl p-4">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-400">
                  <Calendar className="h-4 w-4 text-cyan-400" />
                  Date & Time
                </p>
                <p className="mt-1.5 font-medium text-white">
                  {new Date(event.dateTime).toLocaleString()}
                </p>
              </div>

              <div className="glass-panel rounded-2xl p-4">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-400">
                  <Ticket className="h-4 w-4 text-purple-400" />
                  Ticket Price
                </p>
                <p className="mt-1.5 font-display text-xl font-bold text-white">
                  {formatCurrency(event.ticketPrice)}
                </p>
              </div>

              <div className="glass-panel rounded-2xl p-4">
                <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-400">
                  <Users className="h-4 w-4 text-emerald-400" />
                  Available Seats
                </p>
                <p
                  className={`mt-1.5 font-display text-xl font-bold ${
                    isSoldOut ? 'text-rose-400' : 'text-emerald-300'
                  }`}
                >
                  {event.seatsAvailable} seats left
                </p>
              </div>
            </div>

            {successMsg && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  {successMsg}
                </span>
                <Link
                  to="/bookings"
                  className="rounded-full bg-emerald-500/20 px-4 py-1.5 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30"
                >
                  View My Bookings
                </Link>
              </div>
            )}
          </div>

          {/* Booking Widget */}
          <div className="lg:col-span-5">
            <div className="glass-panel rounded-3xl p-6">
              <h2 className="font-display text-xl font-bold text-white">Reserve Your Seats</h2>
              <p className="mt-1 text-xs text-slate-400">
                Instant confirmation • Free cancellation before event starts
              </p>

              <div className="mt-6">
                <label
                  htmlFor="details-ticket-qty"
                  className="block text-sm font-medium text-slate-200"
                >
                  Ticket Quantity
                </label>
                <div className="mt-2 flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease tickets"
                    disabled={isDisabled || tickets <= 1}
                    onClick={() => setTickets((t) => Math.max(1, t - 1))}
                    className="rounded-xl border border-white/10 bg-white/5 p-3 text-white hover:bg-white/10 disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    id="details-ticket-qty"
                    type="number"
                    min={1}
                    max={Math.max(1, event.seatsAvailable)}
                    value={tickets}
                    disabled={isDisabled}
                    onChange={(e) =>
                      setTickets(
                        Math.max(1, Math.min(event.seatsAvailable || 1, Number(e.target.value) || 1))
                      )
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#070811] py-2.5 text-center font-display text-lg font-bold text-white focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Increase tickets"
                    disabled={isDisabled || tickets >= event.seatsAvailable}
                    onClick={() => setTickets((t) => Math.min(event.seatsAvailable, t + 1))}
                    className="rounded-xl border border-white/10 bg-white/5 p-3 text-white hover:bg-white/10 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-6 space-y-2 rounded-2xl border border-white/10 bg-[#070811]/80 p-4 text-sm">
                <div className="flex justify-between text-slate-400">
                  <span>
                    {tickets} × {formatCurrency(event.ticketPrice)}
                  </span>
                  <span>{totalPrice}</span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2.5 font-display text-lg font-bold text-white">
                  <span>Total Price</span>
                  <span className="text-cyan-300">{totalPrice}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={isDisabled}
                onClick={() => setModalOpen(true)}
                className={`mt-6 w-full rounded-2xl py-3.5 text-sm font-semibold transition ${
                  isDisabled
                    ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                    : 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-xl shadow-violet-600/30 hover:brightness-110'
                }`}
              >
                {hasStarted
                  ? 'Event Already Started'
                  : isSoldOut
                    ? 'Sold Out'
                    : 'Book Tickets'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {modalOpen && (
        <BookingModal
          event={event}
          initialTickets={tickets}
          onClose={() => setModalOpen(false)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </main>
  );
}
