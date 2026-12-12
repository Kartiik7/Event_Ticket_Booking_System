import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { AUTH_STORAGE_KEY } from '../auth/context'
import { server } from '../test/server'
import { MyBookingsPage } from './MyBookingsPage'

const session = {
  token: 'bookings-token',
  user: {
    id: 'user-1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    role: 'USER' as const,
  },
}

const confirmedBooking = {
  id: 'booking-1',
  tickets: 2,
  totalPriceCents: 5000,
  status: 'CONFIRMED' as const,
  bookedAt: '2026-12-10T12:00:00.000Z',
  event: {
    id: 'event-1',
    code: 'SUMMER-27',
    name: 'Summer Concert',
    venue: 'Riverside Park',
    dateTime: '2027-06-18T19:00:00.000Z',
  },
}

function renderMyBookingsPage() {
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
  return render(
    <AuthProvider>
      <MyBookingsPage />
    </AuthProvider>,
  )
}

function respondWithBookings(bookings: unknown[]) {
  server.use(
    http.get(/\/api\/bookings\/me$/, () =>
      HttpResponse.json({ bookings }),
    ),
  )
}

describe('my bookings page', () => {
  it('renders event details, tickets, total, and confirmed status', async () => {
    respondWithBookings([confirmedBooking])
    renderMyBookingsPage()

    expect(
      await screen.findByRole('heading', { name: 'Summer Concert' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Riverside Park')).toBeInTheDocument()
    expect(screen.getByText('Jun 18, 2027, 7:00 PM')).toBeInTheDocument()
    expect(screen.getByText('2 tickets')).toBeInTheDocument()
    expect(screen.getByText('$50.00')).toBeInTheDocument()
    expect(screen.getByText('CONFIRMED')).toBeInTheDocument()
  })

  it('shows an empty state when the user has no bookings', async () => {
    respondWithBookings([])
    renderMyBookingsPage()

    expect(
      await screen.findByText("You don't have any bookings yet."),
    ).toBeInTheDocument()
  })

  it('shows cancel only for confirmed bookings whose event has not started', async () => {
    respondWithBookings([
      confirmedBooking,
      {
        ...confirmedBooking,
        id: 'booking-started',
        event: {
          ...confirmedBooking.event,
          id: 'event-started',
          name: 'Started Event',
          dateTime: '2020-06-18T19:00:00.000Z',
        },
      },
      {
        ...confirmedBooking,
        id: 'booking-cancelled',
        status: 'CANCELLED' as const,
        event: {
          ...confirmedBooking.event,
          id: 'event-cancelled',
          name: 'Cancelled Event',
        },
      },
    ])
    renderMyBookingsPage()

    expect(
      await screen.findByRole('button', {
        name: 'Cancel booking for Summer Concert',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', {
        name: 'Cancel booking for Started Event',
      }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', {
        name: 'Cancel booking for Cancelled Event',
      }),
    ).not.toBeInTheDocument()
    expect(screen.getByText('CANCELLED')).toBeInTheDocument()
  })

  it('confirms cancellation, posts it, then refreshes the booking status', async () => {
    let listRequests = 0
    let cancelRequests = 0
    const cancelledBooking = { ...confirmedBooking, status: 'CANCELLED' as const }
    server.use(
      http.get(/\/api\/bookings\/me$/, () => {
        listRequests += 1
        return HttpResponse.json({
          bookings: [listRequests === 1 ? confirmedBooking : cancelledBooking],
        })
      }),
      http.post(/\/api\/bookings\/booking-1\/cancel$/, () => {
        cancelRequests += 1
        return HttpResponse.json({ booking: cancelledBooking })
      }),
    )
    const user = userEvent.setup()
    renderMyBookingsPage()
    await screen.findByRole('heading', { name: 'Summer Concert' })
    await user.click(
      screen.getByRole('button', {
        name: 'Cancel booking for Summer Concert',
      }),
    )

    expect(
      screen.getByRole('dialog', { name: 'Confirm cancellation' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirm cancellation' }))

    await waitFor(() => expect(listRequests).toBe(2))
    expect(cancelRequests).toBe(1)
    expect(await screen.findByText('CANCELLED')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', {
        name: 'Cancel booking for Summer Concert',
      }),
    ).not.toBeInTheDocument()
  })

  it('shows a server cancellation error in the confirmation dialog', async () => {
    respondWithBookings([confirmedBooking])
    server.use(
      http.post(/\/api\/bookings\/booking-1\/cancel$/, () =>
        HttpResponse.json(
          {
            error: {
              code: 'EVENT_STARTED',
              message: 'Event has already started',
            },
          },
          { status: 409 },
        ),
      ),
    )
    const user = userEvent.setup()
    renderMyBookingsPage()
    await screen.findByRole('heading', { name: 'Summer Concert' })
    await user.click(
      screen.getByRole('button', {
        name: 'Cancel booking for Summer Concert',
      }),
    )
    await user.click(screen.getByRole('button', { name: 'Confirm cancellation' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Event has already started',
    )
    expect(
      screen.getByRole('dialog', { name: 'Confirm cancellation' }),
    ).toBeInTheDocument()
  })
})
