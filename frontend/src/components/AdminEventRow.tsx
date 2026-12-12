import { AddSeatsForm } from './AddSeatsForm'
import { formatEventDate, formatPrice } from '../lib/format'
import type { EventListItem } from '../types/event'

interface AdminEventRowProps {
  addSeatsError: string
  event: EventListItem
  isAddSeatsOpen: boolean
  isAddingSeats: boolean
  onAddSeats: (seats: number) => void
  onCancelAddSeats: () => void
  onDelete: () => void
  onEdit: () => void
  onStartAddSeats: () => void
}

export function AdminEventRow({
  addSeatsError,
  event,
  isAddSeatsOpen,
  isAddingSeats,
  onAddSeats,
  onCancelAddSeats,
  onDelete,
  onEdit,
  onStartAddSeats,
}: AdminEventRowProps) {
  return (
    <>
      <tr>
        <th className="px-4 py-3 font-semibold text-slate-900" scope="row">
          {event.name}
        </th>
        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
          {event.code}
        </td>
        <td className="px-4 py-3 text-slate-600">{event.venue}</td>
        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
          {formatEventDate(event.dateTime)}
        </td>
        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
          {formatPrice(event.priceCents)}
        </td>
        <td className="px-4 py-3 font-medium text-slate-900">
          {event.seatsAvailable}
        </td>
        <td className="px-4 py-3">
          <div className="flex flex-wrap gap-2">
            <button
              aria-label={`Edit event: ${event.name}`}
              className="rounded-md px-2 py-1 font-semibold text-indigo-700 hover:bg-indigo-50"
              onClick={onEdit}
              type="button"
            >
              Edit
            </button>
            <button
              aria-label={`Add seats for ${event.name}`}
              className="rounded-md px-2 py-1 font-semibold text-indigo-700 hover:bg-indigo-50"
              onClick={onStartAddSeats}
              type="button"
            >
              Add seats
            </button>
            <button
              aria-label={`Delete event: ${event.name}`}
              className="rounded-md px-2 py-1 font-semibold text-red-700 hover:bg-red-50"
              onClick={onDelete}
              type="button"
            >
              Delete
            </button>
          </div>
        </td>
      </tr>
      {isAddSeatsOpen && (
        <tr>
          <td className="px-4 py-4" colSpan={7}>
            <AddSeatsForm
              isSubmitting={isAddingSeats}
              onCancel={onCancelAddSeats}
              onSubmit={onAddSeats}
              serverError={addSeatsError}
            />
          </td>
        </tr>
      )}
    </>
  )
}
