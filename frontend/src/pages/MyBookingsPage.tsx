import { useCallback, useEffect, useState } from 'react';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import { api } from '../services/api';
import { BookingItem } from '../types';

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

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white">My Bookings</h1>
        <p className="mt-1 text-slate-400">
          Review your ticket reservations or cancel before the event starts
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-slate-400">Loading your bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 py-16 text-center text-slate-400">
          You have not booked any tickets yet.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted = new Date(booking.eventDateTime).getTime() <= Date.now();
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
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

                  <h2 className="text-lg font-bold text-white">{booking.eventName}</h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-indigo-400" />
                      {booking.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-indigo-400" />
                      {new Date(booking.eventDateTime).toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Ticket className="h-4 w-4 text-indigo-400" />
                      {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Booked on {new Date(booking.bookingDateTime).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-slate-800 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-400">Total Paid</p>
                    <p className="text-xl font-bold text-white">${booking.totalPrice.toFixed(2)}</p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
