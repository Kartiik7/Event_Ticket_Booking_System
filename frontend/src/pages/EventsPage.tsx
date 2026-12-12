import { useEffect, useMemo, useState } from 'react'
import { createApiClient } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { EventCard } from '../components/EventCard'
import {
  EventFilters,
  type EventFiltersState,
} from '../components/EventFilters'
import type { EventListItem } from '../types/event'

const emptyFilters: EventFiltersState = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
}

export function EventsPage() {
  const { token, logout } = useAuth()
  const [filters, setFilters] = useState(emptyFilters)
  const [debouncedText, setDebouncedText] = useState({
    name: '',
    venue: '',
  })
  const [requestResult, setRequestResult] = useState<{
    path: string
    refreshVersion: number
    events: EventListItem[]
    errorMessage: string
  }>({ path: '', refreshVersion: -1, events: [], errorMessage: '' })
  const [refreshVersion, setRefreshVersion] = useState(0)

  const request = useMemo(
    () =>
      createApiClient({
        getToken: () => token,
        onUnauthorized: logout,
      }),
    [logout, token],
  )

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedText((current) => {
        const name = filters.name.trim()
        const venue = filters.venue.trim()
        return current.name === name && current.venue === venue
          ? current
          : { name, venue }
      })
    }, 300)

    return () => window.clearTimeout(timeout)
  }, [filters.name, filters.venue])

  const params = new URLSearchParams()
  if (debouncedText.name) params.set('name', debouncedText.name)
  if (debouncedText.venue) params.set('venue', debouncedText.venue)
  if (filters.category) params.set('category', filters.category)
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)

  for (const field of ['minPrice', 'maxPrice'] as const) {
    const value = filters[field].trim()
    if (!value) continue

    const price = Number(value)
    if (Number.isFinite(price) && price >= 0) {
      params.set(field, String(Math.round(price * 100)))
    }
  }

  const query = params.toString()
  const requestPath = query ? `/api/events/search?${query}` : '/api/events'
  const hasCurrentResult =
    requestResult.path === requestPath &&
    requestResult.refreshVersion === refreshVersion

  useEffect(() => {
    const controller = new AbortController()

    request<{ events: EventListItem[] }>(requestPath, {
      signal: controller.signal,
    })
      .then((result) =>
        setRequestResult({
          path: requestPath,
          refreshVersion,
          events: result.events,
          errorMessage: '',
        }),
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setRequestResult({
          path: requestPath,
          refreshVersion,
          events: [],
          errorMessage:
            error instanceof Error ? error.message : 'Unable to load events.',
        })
      })

    return () => controller.abort()
  }, [request, requestPath, refreshVersion])

  function handleFilterChange(
    field: keyof EventFiltersState,
    value: string,
  ) {
    setFilters((current) => ({ ...current, [field]: value }))
  }

  function clearFilters() {
    setFilters({ ...emptyFilters })
    setDebouncedText({ name: '', venue: '' })
  }

  function refreshEvents() {
    setRefreshVersion((version) => version + 1)
  }

  const hasActiveFilters = Object.values(filters).some(
    (value) => value.trim() !== '',
  )

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <header className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">
          Find your next experience
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
          Upcoming events
        </h1>
      </header>

      <EventFilters
        filters={filters}
        hasActiveFilters={hasActiveFilters}
        onClear={clearFilters}
        onFilterChange={handleFilterChange}
      />

      {!hasCurrentResult ? (
        <p className="py-8 text-center text-slate-600" role="status">
          Loading events...
        </p>
      ) : requestResult.errorMessage ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm text-red-800" role="alert">
            {requestResult.errorMessage}
          </p>
          <button
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            onClick={refreshEvents}
            type="button"
          >
            Retry
          </button>
        </div>
      ) : requestResult.events.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-12 text-center text-slate-600">
          No events found.
        </p>
      ) : (
        <section
          aria-label="Events"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {requestResult.events.map((event) => (
            <EventCard
              event={event}
              key={event.id}
              onBookingSuccess={refreshEvents}
            />
          ))}
        </section>
      )}
    </main>
  )
}
