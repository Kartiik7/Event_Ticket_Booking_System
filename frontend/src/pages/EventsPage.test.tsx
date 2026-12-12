import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../auth/AuthContext'
import { AUTH_STORAGE_KEY } from '../auth/context'
import { server } from '../test/server'
import { EventsPage } from './EventsPage'

const session = {
  token: 'events-token',
  user: {
    id: 'user-1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    role: 'USER' as const,
  },
}

const concert = {
  id: 'event-1',
  code: 'SUMMER-27',
  name: 'Summer Concert',
  venue: 'Riverside Park',
  category: 'concert',
  dateTime: '2027-06-18T19:00:00.000Z',
  priceCents: 2500,
  seatsAvailable: 4,
}

function renderEventsPage() {
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
  return render(
    <AuthProvider>
      <EventsPage />
    </AuthProvider>,
  )
}

describe('events dashboard', () => {
  it('shows loading before rendering events and their details', async () => {
    let releaseResponse = () => {}
    const responseGate = new Promise<void>((resolve) => {
      releaseResponse = resolve
    })
    server.use(
      http.get(/\/api\/events$/, async () => {
        await responseGate
        return HttpResponse.json({
          events: [
            concert,
            {
              ...concert,
              id: 'event-2',
              code: 'SOLD-OUT',
              name: 'Sold Out Conference',
              category: 'conference',
              seatsAvailable: 0,
            },
          ],
        })
      }),
    )
    renderEventsPage()

    expect(screen.getByRole('status')).toHaveTextContent('Loading events')
    releaseResponse()

    expect(
      await screen.findByRole('heading', { name: 'Summer Concert' }),
    ).toBeInTheDocument()
    expect(screen.getByText('concert')).toBeInTheDocument()
    expect(screen.getByText('Riverside Park')).toBeInTheDocument()
    expect(screen.getByText('Jun 18, 2027, 7:00 PM')).toBeInTheDocument()
    expect(screen.getByText('$25.00')).toBeInTheDocument()
    expect(screen.getByText('4 seats left')).toBeInTheDocument()
    expect(screen.getByText('SOLD OUT')).toBeInTheDocument()
  })

  it('shows an empty state when there are no events', async () => {
    server.use(
      http.get(/\/api\/events$/, () => HttpResponse.json({ events: [] })),
    )
    renderEventsPage()

    expect(await screen.findByText('No events found.')).toBeInTheDocument()
  })

  it('shows a load error and retries the request', async () => {
    let requestCount = 0
    server.use(
      http.get(/\/api\/events$/, () => {
        requestCount += 1
        if (requestCount === 1) {
          return HttpResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Please retry' } },
            { status: 500 },
          )
        }
        return HttpResponse.json({ events: [concert] })
      }),
    )
    const user = userEvent.setup()
    renderEventsPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Please retry')
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    expect(
      await screen.findByRole('heading', { name: 'Summer Concert' }),
    ).toBeInTheDocument()
    expect(requestCount).toBe(2)
  })

  it('debounces text filters and sends all selected filters with prices in cents', async () => {
    let query: URLSearchParams | undefined
    server.use(
      http.get(/\/api\/events$/, () => HttpResponse.json({ events: [] })),
      http.get(/\/api\/events\/search$/, ({ request }) => {
        query = new URL(request.url).searchParams
        return HttpResponse.json({ events: [] })
      }),
    )
    const user = userEvent.setup()
    renderEventsPage()
    await screen.findByText('No events found.')

    await user.type(screen.getByLabelText('Name'), 'Summer')
    await user.type(screen.getByLabelText('Venue'), 'Riverside')
    await user.selectOptions(screen.getByLabelText('Category'), 'concert')
    await user.type(screen.getByLabelText('From'), '2027-06-01')
    await user.type(screen.getByLabelText('To'), '2027-06-30')
    await user.type(screen.getByLabelText('Minimum price'), '12.50')
    await user.type(screen.getByLabelText('Maximum price'), '40.00')

    await waitFor(() => {
      expect(query?.get('name')).toBe('Summer')
      expect(query?.get('venue')).toBe('Riverside')
      expect(query?.get('category')).toBe('concert')
      expect(query?.get('from')).toBe('2027-06-01')
      expect(query?.get('to')).toBe('2027-06-30')
      expect(query?.get('minPrice')).toBe('1250')
      expect(query?.get('maxPrice')).toBe('4000')
    })
  })

  it('clears filters and restores the unfiltered event list', async () => {
    server.use(
      http.get(/\/api\/events$/, () =>
        HttpResponse.json({ events: [{ ...concert, name: 'All Events' }] }),
      ),
      http.get(/\/api\/events\/search$/, () =>
        HttpResponse.json({ events: [{ ...concert, name: 'Filtered Event' }] }),
      ),
    )
    const user = userEvent.setup()
    renderEventsPage()

    expect(
      await screen.findByRole('heading', { name: 'All Events' }),
    ).toBeInTheDocument()
    await user.type(screen.getByLabelText('Name'), 'Filtered')

    expect(
      await screen.findByRole('heading', { name: 'Filtered Event' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(
      await screen.findByRole('heading', { name: 'All Events' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Filtered Event' }),
    ).not.toBeInTheDocument()
  })
})
