import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AdminRoute } from '../auth/AdminRoute'
import { AuthProvider } from '../auth/AuthContext'
import { AUTH_STORAGE_KEY } from '../auth/context'
import { Navbar } from '../components/Navbar'
import { server } from '../test/server'
import { AdminPage } from './AdminPage'

const adminSession = {
  token: 'admin-token',
  user: {
    id: 'admin-1',
    name: 'Ada Admin',
    email: 'admin@example.com',
    role: 'ADMIN' as const,
  },
}

const userSession = {
  token: 'user-token',
  user: {
    id: 'user-1',
    name: 'Grace Hopper',
    email: 'grace@example.com',
    role: 'USER' as const,
  },
}

const event = {
  id: 'event-1',
  code: 'SUMMIT-27',
  name: 'Product Summit',
  venue: 'City Convention Center',
  category: 'conference',
  dateTime: '2030-06-15T12:30:45.000Z',
  priceCents: 4999,
  seatsAvailable: 25,
}

function setSession(session: typeof adminSession | typeof userSession) {
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
}

function renderAdminPage() {
  setSession(adminSession)
  return render(
    <AuthProvider>
      <AdminPage />
    </AuthProvider>,
  )
}

function respondWithEvents(events: typeof event[] = []) {
  server.use(
    http.get(/\/api\/events$/, () => HttpResponse.json({ events })),
  )
}

async function fillCreateEventForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Event code'), 'NEW-CONCERT')
  await user.type(screen.getByLabelText('Event name'), 'New Concert')
  await user.type(screen.getByLabelText('Venue'), 'Main Stage')
  await user.type(screen.getByLabelText('Category'), 'concert')
  await user.type(
    screen.getByLabelText('Date and time'),
    '2030-06-15T12:30',
  )
  await user.type(screen.getByLabelText('Price (dollars)'), '19.99')
  await user.type(screen.getByLabelText('Seats available'), '20')
}

function toLocalDateTime(dateTime: string) {
  const date = new Date(dateTime)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19)
}

describe('admin event management', () => {
  it('shows the Admin link to administrators', () => {
    setSession(adminSession)
    render(
      <AuthProvider>
        <MemoryRouter>
          <Navbar />
        </MemoryRouter>
      </AuthProvider>,
    )

    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute(
      'href',
      '/admin',
    )
  })

  it('hides the Admin link from regular users', () => {
    setSession(userSession)
    render(
      <AuthProvider>
        <MemoryRouter>
          <Navbar />
        </MemoryRouter>
      </AuthProvider>,
    )

    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
  })

  it('redirects a regular user away from the admin route', () => {
    setSession(userSession)
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/" element={<p>Events home</p>} />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <p>Admin page</p>
                </AdminRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    )

    expect(screen.getByText('Events home')).toBeInTheDocument()
    expect(screen.queryByText('Admin page')).not.toBeInTheDocument()
  })

  it('validates required fields before creating an event', async () => {
    respondWithEvents()
    const user = userEvent.setup()
    renderAdminPage()
    await screen.findByText('No upcoming events.')
    await user.click(screen.getByRole('button', { name: 'Add event' }))
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(screen.getByText('Event code is required')).toBeInTheDocument()
    expect(screen.getByText('Event name is required')).toBeInTheDocument()
    expect(screen.getByText('Venue is required')).toBeInTheDocument()
    expect(screen.getByText('Category is required')).toBeInTheDocument()
  })

  it('creates an event with the entered price converted to cents', async () => {
    let payload: unknown
    respondWithEvents()
    server.use(
      http.post(/\/api\/events$/, async ({ request }) => {
        payload = await request.json()
        return HttpResponse.json(
          { event },
          { status: 201 },
        )
      }),
    )
    const user = userEvent.setup()
    renderAdminPage()
    await screen.findByText('No upcoming events.')
    await user.click(screen.getByRole('button', { name: 'Add event' }))
    await fillCreateEventForm(user)
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    await waitFor(() => {
      expect(payload).toEqual({
        code: 'NEW-CONCERT',
        name: 'New Concert',
        venue: 'Main Stage',
        category: 'concert',
        dateTime: new Date('2030-06-15T12:30').toISOString(),
        priceCents: 1999,
        seatsAvailable: 20,
      })
    })
  })

  it('displays the duplicate event code error in the form', async () => {
    respondWithEvents()
    server.use(
      http.post(/\/api\/events$/, () =>
        HttpResponse.json(
          {
            error: {
              code: 'DUPLICATE_EVENT_CODE',
              message: 'Event code is already in use',
            },
          },
          { status: 409 },
        ),
      ),
    )
    const user = userEvent.setup()
    renderAdminPage()
    await screen.findByText('No upcoming events.')
    await user.click(screen.getByRole('button', { name: 'Add event' }))
    await fillCreateEventForm(user)
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Event code is already in use',
    )
  })

  it('prefills the edit form and omits seats from the update payload', async () => {
    let payload: unknown
    respondWithEvents([event])
    server.use(
      http.put(/\/api\/events\/event-1$/, async ({ request }) => {
        payload = await request.json()
        return HttpResponse.json({ event })
      }),
    )
    const user = userEvent.setup()
    renderAdminPage()
    await screen.findByText('Product Summit')
    await user.click(
      screen.getByRole('button', { name: 'Edit event: Product Summit' }),
    )

    expect(screen.getByLabelText('Event code')).toHaveValue('SUMMIT-27')
    expect(screen.getByLabelText('Event name')).toHaveValue('Product Summit')
    expect(screen.getByLabelText('Venue')).toHaveValue(
      'City Convention Center',
    )
    expect(screen.getByLabelText('Price (dollars)')).toHaveValue(49.99)
    expect(screen.getByLabelText('Date and time')).toHaveValue(
      `${toLocalDateTime(event.dateTime)}.000`,
    )
    expect(screen.queryByLabelText('Seats available')).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText('Price (dollars)'))
    await user.type(screen.getByLabelText('Price (dollars)'), '60.00')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(payload).toEqual({
        code: 'SUMMIT-27',
        name: 'Product Summit',
        venue: 'City Convention Center',
        category: 'conference',
        dateTime: event.dateTime,
        priceCents: 6000,
      })
    })
  })

  it('asks before deleting and shows the event-has-bookings error', async () => {
    respondWithEvents([event])
    server.use(
      http.delete(/\/api\/events\/event-1$/, () =>
        HttpResponse.json(
          {
            error: {
              code: 'EVENT_HAS_BOOKINGS',
              message: 'Event has one or more bookings',
            },
          },
          { status: 409 },
        ),
      ),
    )
    const user = userEvent.setup()
    renderAdminPage()
    await screen.findByText('Product Summit')
    await user.click(
      screen.getByRole('button', { name: 'Delete event: Product Summit' }),
    )

    expect(
      screen.getByRole('dialog', { name: 'Confirm deletion' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete event' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Event has one or more bookings',
    )
    expect(
      screen.getByRole('dialog', { name: 'Confirm deletion' }),
    ).toBeInTheDocument()
  })

  it('adds seats and refreshes the displayed availability', async () => {
    let listRequests = 0
    let payload: unknown
    server.use(
      http.get(/\/api\/events$/, () => {
        listRequests += 1
        return HttpResponse.json({
          events: [{ ...event, seatsAvailable: listRequests === 1 ? 5 : 9 }],
        })
      }),
      http.post(/\/api\/events\/event-1\/add-seats$/, async ({ request }) => {
        payload = await request.json()
        return HttpResponse.json({
          event: { ...event, seatsAvailable: 9 },
        })
      }),
    )
    const user = userEvent.setup()
    renderAdminPage()
    await screen.findByText('Product Summit')
    await user.click(
      screen.getByRole('button', { name: 'Add seats for Product Summit' }),
    )
    await user.type(screen.getByLabelText('Seats to add'), '4')
    await user.click(screen.getByRole('button', { name: 'Add seats' }))

    await waitFor(() => expect(listRequests).toBe(2))
    expect(payload).toEqual({ seats: 4 })
    expect(screen.getByRole('cell', { name: '9' })).toBeInTheDocument()
  })
})
