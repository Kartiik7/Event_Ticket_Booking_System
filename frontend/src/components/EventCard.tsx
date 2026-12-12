import type { EventListItem } from '../types/event'
import { formatEventDate, formatPrice } from '../lib/format'

interface EventCardProps {
  event: EventListItem
}

export function EventCard({ event }: EventCardProps) {
  return (
    <article className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
          {event.category}
        </span>
        {event.seatsAvailable === 0 && (
          <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold tracking-wide text-red-700">
            SOLD OUT
          </span>
        )}
      </div>
      <h2 className="mt-4 text-xl font-bold text-slate-900">{event.name}</h2>
      <p className="mt-1 text-sm text-slate-600">{event.venue}</p>
      <time
        className="mt-4 text-sm text-slate-600"
        dateTime={event.dateTime}
      >
        {formatEventDate(event.dateTime)}
      </time>
      <div className="mt-auto flex items-end justify-between gap-3 pt-6">
        <p className="text-lg font-bold text-slate-900">
          {formatPrice(event.priceCents)}
        </p>
        <p className="text-right text-sm text-slate-600">
          {event.seatsAvailable === 0
            ? 'No seats left'
            : `${event.seatsAvailable} ${
                event.seatsAvailable === 1 ? 'seat' : 'seats'
              } left`}
        </p>
      </div>
    </article>
  )
}
