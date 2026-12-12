import { useEffect, useMemo, useState } from 'react'
import { createApiClient } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { BookingRow } from '../components/BookingRow'
import { ConfirmDialog } from '../components/ConfirmDialog'
import type { BookingListItem } from '../types/booking'

interface BookingsResult {
  refreshVersion: number
  bookings: BookingListItem[]
  errorMessage: string
}

export function MyBookingsPage() {
  const { token, logout } = useAuth()
  const [bookingsResult, setBookingsResult] = useState<BookingsResult>({
    refreshVersion: -1,
    bookings: [],
    errorMessage: '',
  })
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [bookingToCancel, setBookingToCancel] =
    useState<BookingListItem | null>(null)
  const [cancelError, setCancelError] = useState('')
  const [isCancelling, setIsCancelling] = useState(false)

  const request = useMemo(
    () =>
      createApiClient({
        getToken: () => token,
        onUnauthorized: logout,
      }),
    [logout, token],
  )

  useEffect(() => {
    const controller = new AbortController()

    request<{ bookings: BookingListItem[] }>('/api/bookings/me', {
      signal: controller.signal,
    })
      .then((result) =>
        setBookingsResult({
          refreshVersion,
          bookings: result.bookings,
          errorMessage: '',
        }),
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setBookingsResult({
          refreshVersion,
          bookings: [],
          errorMessage:
            error instanceof Error ? error.message : 'Unable to load bookings.',
        })
      })

    return () => controller.abort()
  }, [refreshVersion, request])

  const hasCurrentResult =
    bookingsResult.refreshVersion === refreshVersion

  function refreshBookings() {
    setRefreshVersion((version) => version + 1)
  }

  async function confirmCancellation() {
    if (!bookingToCancel) return

    setCancelError('')
    setIsCancelling(true)
    try {
      await request<unknown>(
        `/api/bookings/${bookingToCancel.id}/cancel`,
        { method: 'POST' },
      )
      setBookingToCancel(null)
      refreshBookings()
    } catch (error) {
      setCancelError(
        error instanceof Error ? error.message : 'Unable to cancel booking.',
      )
    } finally {
      setIsCancelling(false)
    }
  }

  function closeDialog() {
    if (isCancelling) return
    setCancelError('')
    setBookingToCancel(null)
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-10">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">
          Your tickets
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
          My bookings
        </h1>
      </header>

      {!hasCurrentResult ? (
        <p className="py-8 text-center text-slate-600" role="status">
          Loading your bookings...
        </p>
      ) : bookingsResult.errorMessage ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm text-red-800" role="alert">
            {bookingsResult.errorMessage}
          </p>
          <button
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            onClick={refreshBookings}
            type="button"
          >
            Retry
          </button>
        </div>
      ) : bookingsResult.bookings.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-12 text-center text-slate-600">
          You don't have any bookings yet.
        </p>
      ) : (
        <section aria-label="Your bookings" className="space-y-4">
          {bookingsResult.bookings.map((booking) => (
            <BookingRow
              booking={booking}
              key={booking.id}
              onCancel={(selectedBooking) => {
                setCancelError('')
                setBookingToCancel(selectedBooking)
              }}
            />
          ))}
        </section>
      )}

      {bookingToCancel && (
        <ConfirmDialog
          cancelLabel="Keep booking"
          confirmLabel="Confirm cancellation"
          errorMessage={cancelError}
          isDangerous
          isSubmitting={isCancelling}
          message={`Cancel your booking for ${bookingToCancel.event.name}? The tickets will be returned to the event.`}
          onClose={closeDialog}
          onConfirm={confirmCancellation}
          pendingLabel="Cancelling..."
          title="Confirm cancellation"
        />
      )}
    </main>
  )
}
