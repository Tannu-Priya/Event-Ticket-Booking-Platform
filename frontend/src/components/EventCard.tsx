import { useState } from 'react';
import { ArrowUpRight, Calendar, MapPin, Tag, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EventItem } from '../types';
import { formatCurrency, getCategoryMeta } from '../utils/eventPresentation';
import { EventCoverVisual } from './ui/EventCoverVisual';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const hasStarted = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut;
  const meta = getCategoryMeta(event.category);

  const buttonLabel = hasStarted
    ? 'Event Started'
    : isSoldOut
      ? 'Sold Out'
      : 'Book Tickets';

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) return;
    if (window.innerWidth < 768) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 7, ry: x * 7 });
  };

  return (
    <article
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
      className="group relative flex flex-col justify-between overflow-hidden rounded-3xl p-[1px] transition-all duration-300 ease-out hover:-translate-y-1.5"
    >
      {/* Animated gradient border layer */}
      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-br from-white/10 via-violet-500/20 to-cyan-500/15 opacity-70 transition-opacity duration-300 group-hover:from-violet-500/60 group-hover:via-purple-500/50 group-hover:to-cyan-400/60 group-hover:opacity-100" />

      <div className="glass-card relative flex h-full flex-col justify-between overflow-hidden rounded-[calc(1.5rem-1px)]">
        <div>
          {/* Cover Visual */}
          <div className="relative h-44 w-full overflow-hidden">
            <EventCoverVisual
              category={event.category}
              eventCode={event.eventCode}
              className="h-full w-full"
            />
            <div className="absolute left-4 right-4 top-3.5 flex items-center justify-between gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-md ${meta.badgeClass}`}
              >
                {meta.shortLabel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/50 px-2.5 py-1 font-mono text-[11px] text-slate-200 backdrop-blur-md">
                <Tag className="h-3 w-3 text-cyan-300" />
                {event.eventCode}
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="p-5">
            <h3 className="font-display text-lg font-bold leading-snug text-white transition-colors group-hover:text-cyan-200">
              {event.name}
            </h3>

            <div className="mt-3.5 space-y-2 text-sm text-slate-300">
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-violet-400" />
                <span className="truncate">{event.venue}</span>
              </p>
              <p className="flex items-center gap-2">
                <Calendar className="h-4 w-4 shrink-0 text-cyan-400" />
                <span>{new Date(event.dateTime).toLocaleString()}</span>
              </p>
              <p className="flex items-center gap-2">
                <Users className="h-4 w-4 shrink-0 text-purple-400" />
                <span className={isSoldOut ? 'font-medium text-rose-400' : 'text-emerald-300'}>
                  {isSoldOut ? '0 seats left' : `${event.seatsAvailable} seats left`}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-white/10 bg-white/[0.02] px-5 py-4">
          <div className="mb-3 flex items-baseline justify-between">
            <span className="text-xs uppercase tracking-wider text-slate-400">Ticket Price</span>
            <span className="font-display text-2xl font-bold tabular-nums text-white">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to={`/events/${event.id}`}
              state={{ event }}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
            >
              <span>View Details</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              disabled={isDisabled}
              onClick={() => onBook(event)}
              className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                isDisabled
                  ? 'cursor-not-allowed bg-slate-800/80 text-slate-500'
                  : 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-lg shadow-violet-600/25 hover:brightness-110'
              }`}
            >
              {buttonLabel}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
