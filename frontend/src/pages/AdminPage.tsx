import { useEffect, useMemo, useState } from 'react'
import { createApiClient } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { AddSeatsForm } from '../components/AddSeatsForm'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EventForm, type EventFormPayload } from '../components/EventForm'
import { formatEventDate, formatPrice } from '../lib/format'
import type { EventListItem } from '../types/event'

interface EventsResult {
  refreshVersion: number
  events: EventListItem[]
  errorMessage: string
}

export function AdminPage() {
  const { token, logout } = useAuth()
  const [eventsResult, setEventsResult] = useState<EventsResult>({
    refreshVersion: -1,
    events: [],
    errorMessage: '',
  })
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingEvent, setEditingEvent] = useState<EventListItem | null>(null)
  const [eventFormError, setEventFormError] = useState('')
  const [isSavingEvent, setIsSavingEvent] = useState(false)
  const [eventToDelete, setEventToDelete] = useState<EventListItem | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [eventToAddSeats, setEventToAddSeats] =
    useState<EventListItem | null>(null)
  const [addSeatsError, setAddSeatsError] = useState('')
  const [isAddingSeats, setIsAddingSeats] = useState(false)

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

    request<{ events: EventListItem[] }>('/api/events', {
      signal: controller.signal,
    })
      .then((result) =>
        setEventsResult({
          refreshVersion,
          events: result.events,
          errorMessage: '',
        }),
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setEventsResult({
          refreshVersion,
          events: [],
          errorMessage:
            error instanceof Error ? error.message : 'Unable to load events.',
        })
      })

    return () => controller.abort()
  }, [refreshVersion, request])

  const hasCurrentResult =
    eventsResult.refreshVersion === refreshVersion

  function refreshEvents() {
    setRefreshVersion((version) => version + 1)
  }

  function openCreateForm() {
    setEditingEvent(null)
    setEventFormError('')
    setShowCreateForm(true)
  }

  function closeEventForm() {
    setEditingEvent(null)
    setEventFormError('')
    setShowCreateForm(false)
  }

  function openEditForm(event: EventListItem) {
    setShowCreateForm(false)
    setEventFormError('')
    setEditingEvent(event)
  }

  async function saveEvent(payload: EventFormPayload) {
    const method = editingEvent ? 'PUT' : 'POST'
    const path = editingEvent
      ? `/api/events/${editingEvent.id}`
      : '/api/events'

    setEventFormError('')
    setIsSavingEvent(true)
    try {
      await request<{ event: EventListItem }>(path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      closeEventForm()
      refreshEvents()
    } catch (error) {
      setEventFormError(
        error instanceof Error ? error.message : 'Unable to save event.',
      )
    } finally {
      setIsSavingEvent(false)
    }
  }

  async function deleteEvent() {
    if (!eventToDelete) return

    setDeleteError('')
    setIsDeleting(true)
    try {
      await request<unknown>(`/api/events/${eventToDelete.id}`, {
        method: 'DELETE',
      })
      setEventToDelete(null)
      refreshEvents()
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : 'Unable to delete event.',
      )
    } finally {
      setIsDeleting(false)
    }
  }

  async function addSeats(seats: number) {
    if (!eventToAddSeats) return

    setAddSeatsError('')
    setIsAddingSeats(true)
    try {
      await request<{ event: EventListItem }>(
        `/api/events/${eventToAddSeats.id}/add-seats`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ seats }),
        },
      )
      setEventToAddSeats(null)
      refreshEvents()
    } catch (error) {
      setAddSeatsError(
        error instanceof Error ? error.message : 'Unable to add seats.',
      )
    } finally {
      setIsAddingSeats(false)
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">
            Event operations
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Admin events
          </h1>
        </div>
        {!showCreateForm && !editingEvent && (
          <button
            className="rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            onClick={openCreateForm}
            type="button"
          >
            Add event
          </button>
        )}
      </header>

      {(showCreateForm || editingEvent) && (
        <div className="mb-8">
          <EventForm
            event={editingEvent ?? undefined}
            isSubmitting={isSavingEvent}
            key={editingEvent?.id ?? 'new-event'}
            onCancel={closeEventForm}
            onSubmit={saveEvent}
            serverError={eventFormError}
          />
        </div>
      )}

      {!hasCurrentResult ? (
        <p className="py-8 text-center text-slate-600" role="status">
          Loading events...
        </p>
      ) : eventsResult.errorMessage ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm text-red-800" role="alert">
            {eventsResult.errorMessage}
          </p>
          <button
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
            onClick={refreshEvents}
            type="button"
          >
            Retry
          </button>
        </div>
      ) : eventsResult.events.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-12 text-center text-slate-600">
          No upcoming events.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3" scope="col">Event</th>
                <th className="px-4 py-3" scope="col">Code</th>
                <th className="px-4 py-3" scope="col">Venue</th>
                <th className="px-4 py-3" scope="col">Date</th>
                <th className="px-4 py-3" scope="col">Price</th>
                <th className="px-4 py-3" scope="col">Seats</th>
                <th className="px-4 py-3" scope="col">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {eventsResult.events.map((event) => (
                <FragmentEventRow
                  addSeatsError={addSeatsError}
                  event={event}
                  eventToAddSeatsId={eventToAddSeats?.id ?? null}
                  isAddingSeats={isAddingSeats}
                  key={event.id}
                  onAddSeats={addSeats}
                  onCancelAddSeats={() => {
                    setEventToAddSeats(null)
                    setAddSeatsError('')
                  }}
                  onDelete={() => {
                    setDeleteError('')
                    setEventToDelete(event)
                  }}
                  onEdit={() => openEditForm(event)}
                  onStartAddSeats={() => {
                    setAddSeatsError('')
                    setEventToAddSeats(event)
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {eventToDelete && (
        <ConfirmDialog
          cancelLabel="Keep event"
          confirmLabel="Delete event"
          errorMessage={deleteError}
          isSubmitting={isDeleting}
          message={`Delete ${eventToDelete.name}? This action cannot be undone.`}
          onClose={() => {
            if (isDeleting) return
            setEventToDelete(null)
            setDeleteError('')
          }}
          onConfirm={deleteEvent}
          pendingLabel="Deleting..."
          title="Confirm deletion"
        />
      )}
    </main>
  )
}

interface EventRowProps {
  addSeatsError: string
  event: EventListItem
  eventToAddSeatsId: string | null
  isAddingSeats: boolean
  onAddSeats: (seats: number) => void
  onCancelAddSeats: () => void
  onDelete: () => void
  onEdit: () => void
  onStartAddSeats: () => void
}

function FragmentEventRow({
  addSeatsError,
  event,
  eventToAddSeatsId,
  isAddingSeats,
  onAddSeats,
  onCancelAddSeats,
  onDelete,
  onEdit,
  onStartAddSeats,
}: EventRowProps) {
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
      {eventToAddSeatsId === event.id && (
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
