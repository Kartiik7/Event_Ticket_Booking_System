import { useMemo, useState, type FormEvent } from 'react'
import { createApiClient } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { formatPrice } from '../lib/format'
import type { EventListItem } from '../types/event'

interface BookModalProps {
  event: EventListItem
  onBookingSuccess: () => void
  onClose: () => void
}

export function BookModal({
  event,
  onBookingSuccess,
  onClose,
}: BookModalProps) {
  const { token, logout } = useAuth()
  const [tickets, setTickets] = useState(1)
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const request = useMemo(
    () =>
      createApiClient({
        getToken: () => token,
        onUnauthorized: logout,
      }),
    [logout, token],
  )

  async function handleSubmit(eventForm: FormEvent<HTMLFormElement>) {
    eventForm.preventDefault()
    setErrorMessage('')
    setIsSubmitting(true)

    try {
      await request<unknown>(`/api/events/${event.id}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tickets }),
      })
      onBookingSuccess()
      onClose()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to book tickets.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <section
        aria-labelledby="book-modal-title"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-indigo-600">Reserve seats</p>
            <h2
              className="mt-1 text-2xl font-bold text-slate-900"
              id="book-modal-title"
            >
              Book {event.name}
            </h2>
          </div>
          <button
            aria-label="Close booking dialog"
            className="rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
            disabled={isSubmitting}
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>

        <form className="mt-6" onSubmit={handleSubmit}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-700">Tickets</p>
              <p className="mt-1 text-xs text-slate-500">
                {event.seatsAvailable} seats available
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                aria-label="Decrease tickets"
                className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={tickets <= 1 || isSubmitting}
                onClick={() => setTickets((count) => Math.max(1, count - 1))}
                type="button"
              >
                -
              </button>
              <output
                aria-label="Ticket quantity"
                className="min-w-6 text-center font-semibold text-slate-900"
              >
                {tickets}
              </output>
              <button
                aria-label="Increase tickets"
                className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={tickets >= event.seatsAvailable || isSubmitting}
                onClick={() =>
                  setTickets((count) =>
                    Math.min(event.seatsAvailable, count + 1),
                  )
                }
                type="button"
              >
                +
              </button>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
            <p className="text-sm font-medium text-slate-600">Total</p>
            <p className="text-xl font-bold text-slate-900">
              {formatPrice(event.priceCents * tickets)}
            </p>
          </div>

          {errorMessage && (
            <p
              className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800"
              role="alert"
            >
              {errorMessage}
            </p>
          )}

          <button
            className="mt-6 w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? 'Booking...' : 'Confirm booking'}
          </button>
        </form>
      </section>
    </div>
  )
}
