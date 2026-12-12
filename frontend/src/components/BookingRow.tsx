import { hasStarted } from '../lib/eventStatus'
import { formatEventDate, formatPrice } from '../lib/format'
import type { BookingListItem } from '../types/booking'

interface BookingRowProps {
  booking: BookingListItem
  onCancel: (booking: BookingListItem) => void
}

export function BookingRow({ booking, onCancel }: BookingRowProps) {
  const canCancel =
    booking.status === 'CONFIRMED' && !hasStarted(booking.event.dateTime)

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {booking.event.name}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{booking.event.venue}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold tracking-wide ${
            booking.status === 'CONFIRMED'
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {booking.status}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
        <div>
          <p className="text-slate-500">Event date</p>
          <time className="mt-1 block font-medium text-slate-900" dateTime={booking.event.dateTime}>
            {formatEventDate(booking.event.dateTime)}
          </time>
        </div>
        <div>
          <p className="text-slate-500">Tickets</p>
          <p className="mt-1 font-medium text-slate-900">
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
          </p>
        </div>
        <div>
          <p className="text-slate-500">Total</p>
          <p className="mt-1 font-medium text-slate-900">
            {formatPrice(booking.totalPriceCents)}
          </p>
        </div>
      </div>

      {canCancel && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <button
            aria-label={`Cancel booking for ${booking.event.name}`}
            className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
            onClick={() => onCancel(booking)}
            type="button"
          >
            Cancel booking
          </button>
        </div>
      )}
    </article>
  )
}
