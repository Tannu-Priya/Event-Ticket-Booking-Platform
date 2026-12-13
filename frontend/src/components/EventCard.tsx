import { Calendar, MapPin, Tag, Users } from 'lucide-react';
import { EventItem } from '../types';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  concert: 'bg-fuchsia-500/15 text-fuchsia-300 ring-fuchsia-500/30',
  conference: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
};

export function EventCard({ event, onBook }: EventCardProps) {
  const hasStarted = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut;

  const badgeStyle =
    CATEGORY_COLORS[event.category.toLowerCase()] ||
    'bg-indigo-500/15 text-indigo-300 ring-indigo-500/30';

  const buttonLabel = hasStarted
    ? 'Event Started'
    : isSoldOut
      ? 'Sold Out'
      : 'Book Tickets';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg transition hover:border-indigo-500/40 hover:shadow-indigo-500/10">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${badgeStyle}`}>
            {event.category}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-400">
            <Tag className="h-3 w-3" />
            {event.eventCode}
          </span>
        </div>

        <h3 className="text-lg font-bold text-white">{event.name}</h3>

        <div className="mt-3 space-y-2 text-sm text-slate-300">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-400" />
            <span>{new Date(event.dateTime).toLocaleString()}</span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-400" />
            <span className={isSoldOut ? 'font-medium text-rose-400' : 'text-slate-300'}>
              {isSoldOut ? '0 seats left' : `${event.seatsAvailable} seats left`}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
        <div>
          <p className="text-xs text-slate-400">Price per ticket</p>
          <p className="text-xl font-bold text-white">${event.ticketPrice.toFixed(2)}</p>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBook(event)}
          className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            isDisabled
              ? 'cursor-not-allowed bg-slate-800 text-slate-500'
              : 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20 hover:from-indigo-400 hover:to-violet-500'
          }`}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
