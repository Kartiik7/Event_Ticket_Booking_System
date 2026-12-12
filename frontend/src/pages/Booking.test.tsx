import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { AUTH_STORAGE_KEY } from '../auth/context'
import { server } from '../test/server'
import { EventsPage } from './EventsPage'

const session = {
  token: 'booking-token',
  user: {
    id: 'user-1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    role: 'USER' as const,
  },
}

const event = {
  id: 'event-1',
  code: 'SUMMER-27',
  name: 'Summer Concert',
  venue: 'Riverside Park',
  category: 'concert',
  dateTime: '2027-06-18T19:00:00.000Z',
  priceCents: 2500,
  seatsAvailable: 2,
}

function renderBookingPage() {
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
  return render(
    <AuthProvider>
      <EventsPage />
    </AuthProvider>,
  )
}

function respondWithEvents(events = [event]) {
  server.use(
    http.get(/\/api\/events$/, () => HttpResponse.json({ events })),
  )
}

describe('event booking', () => {
  it('disables booking for sold-out and started events', async () => {
    const startedEvent = {
      ...event,
      id: 'event-started',
      name: 'Started Event',
      dateTime: '2020-12-12T08:59:00.000Z',
      seatsAvailable: 3,
    }
    respondWithEvents([
      { ...event, seatsAvailable: 0 },
      startedEvent,
    ])
    renderBookingPage()

    expect(
      await screen.findByRole('button', {
        name: 'Book tickets for Summer Concert',
      }),
    ).toBeDisabled()
    expect(
      screen.getByRole('button', { name: 'Book tickets for Started Event' }),
    ).toBeDisabled()
  })

  it('caps the quantity at the available seats and updates the total', async () => {
    respondWithEvents()
    const user = userEvent.setup()
    renderBookingPage()
    await screen.findByRole('heading', { name: 'Summer Concert' })
    await user.click(
      screen.getByRole('button', {
        name: 'Book tickets for Summer Concert',
      }),
    )
    const dialog = screen.getByRole('dialog', {
      name: 'Book tickets for Summer Concert',
    })

    const increaseButton = screen.getByRole('button', {
      name: 'Increase tickets',
    })
    await user.click(increaseButton)
    await user.click(increaseButton)
    await user.click(increaseButton)

    expect(screen.getByLabelText('Ticket quantity')).toHaveTextContent('2')
    expect(screen.getByText('$50.00')).toBeInTheDocument()
    expect(increaseButton).toBeDisabled()
    expect(dialog).toBeInTheDocument()
  })

  it('posts the selected quantity, closes, and refreshes the event seats', async () => {
    let listRequests = 0
    let requestBody: unknown
    server.use(
      http.get(/\/api\/events$/, () => {
        listRequests += 1
        return HttpResponse.json({
          events: [{ ...event, seatsAvailable: listRequests === 1 ? 2 : 0 }],
        })
      }),
      http.post(/\/api\/events\/event-1\/book$/, async ({ request }) => {
        requestBody = await request.json()
        return HttpResponse.json(
          { booking: { id: 'booking-1', tickets: 2 } },
          { status: 201 },
        )
      }),
    )
    const user = userEvent.setup()
    renderBookingPage()
    await screen.findByRole('heading', { name: 'Summer Concert' })
    await user.click(
      screen.getByRole('button', {
        name: 'Book tickets for Summer Concert',
      }),
    )
    await user.click(screen.getByRole('button', { name: 'Increase tickets' }))
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    await waitFor(() => expect(listRequests).toBe(2))
    expect(requestBody).toEqual({ tickets: 2 })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await screen.findByText('SOLD OUT')).toBeInTheDocument()
  })

  it.each([
    ['INSUFFICIENT_SEATS', 'Not enough seats are available'],
    ['EVENT_STARTED', 'Event has already started'],
  ])('shows the %s server error inside the modal', async (code, message) => {
    respondWithEvents()
    server.use(
      http.post(/\/api\/events\/event-1\/book$/, () =>
        HttpResponse.json(
          { error: { code, message } },
          { status: 409 },
        ),
      ),
    )
    const user = userEvent.setup()
    renderBookingPage()
    await screen.findByRole('heading', { name: 'Summer Concert' })
    await user.click(
      screen.getByRole('button', {
        name: 'Book tickets for Summer Concert',
      }),
    )
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('disables submission while the booking request is pending', async () => {
    let releaseResponse = () => {}
    const responseGate = new Promise<void>((resolve) => {
      releaseResponse = resolve
    })
    respondWithEvents()
    server.use(
      http.post(/\/api\/events\/event-1\/book$/, async () => {
        await responseGate
        return HttpResponse.json(
          { booking: { id: 'booking-1', tickets: 1 } },
          { status: 201 },
        )
      }),
    )
    const user = userEvent.setup()
    renderBookingPage()
    await screen.findByRole('heading', { name: 'Summer Concert' })
    await user.click(
      screen.getByRole('button', {
        name: 'Book tickets for Summer Concert',
      }),
    )
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    expect(screen.getByRole('button', { name: 'Booking...' })).toBeDisabled()
    releaseResponse()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
