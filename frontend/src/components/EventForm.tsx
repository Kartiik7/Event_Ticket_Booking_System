import { useState, type FormEvent } from 'react'
import type { EventListItem } from '../types/event'

export interface EventFormPayload {
  code: string
  name: string
  venue: string
  category: string
  dateTime: string
  priceCents: number
  seatsAvailable?: number
}

interface EventFormProps {
  event?: EventListItem
  isSubmitting: boolean
  serverError: string
  onCancel: () => void
  onSubmit: (payload: EventFormPayload) => void
}

interface EventFormValues {
  code: string
  name: string
  venue: string
  category: string
  dateTime: string
  price: string
  seatsAvailable: string
}

const fieldClassName =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100'

function toLocalDateTime(dateTime: string): string {
  const date = new Date(dateTime)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19)
}

export function EventForm({
  event,
  isSubmitting,
  serverError,
  onCancel,
  onSubmit,
}: EventFormProps) {
  const [values, setValues] = useState<EventFormValues>(() => ({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? '',
    dateTime: event ? toLocalDateTime(event.dateTime) : '',
    price: event ? (event.priceCents / 100).toFixed(2) : '',
    seatsAvailable: event ? String(event.seatsAvailable) : '0',
  }))
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  function updateField(field: keyof EventFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()

    const errors: Record<string, string> = {}
    if (!values.code.trim()) errors.code = 'Event code is required'
    if (!values.name.trim()) errors.name = 'Event name is required'
    if (!values.venue.trim()) errors.venue = 'Venue is required'
    if (!values.category.trim()) errors.category = 'Category is required'
    if (!values.dateTime) {
      errors.dateTime = 'Date and time are required'
    } else if (new Date(values.dateTime).getTime() <= Date.now()) {
      errors.dateTime = 'Date and time must be in the future'
    }

    const priceValue = values.price.trim()
    if (!/^\d+(\.\d{1,2})?$/.test(priceValue)) {
      errors.price = 'Enter a valid price with up to two decimal places'
    }

    if (!event) {
      const seats = Number(values.seatsAvailable)
      if (
        values.seatsAvailable.trim() === '' ||
        !Number.isInteger(seats) ||
        seats < 0
      ) {
        errors.seatsAvailable = 'Enter a whole number of seats (0 or more)'
      }
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    const payload: EventFormPayload = {
      code: values.code.trim().toUpperCase(),
      name: values.name.trim(),
      venue: values.venue.trim(),
      category: values.category.trim(),
      dateTime: new Date(values.dateTime).toISOString(),
      priceCents: Math.round(Number(priceValue) * 100),
    }
    if (!event) payload.seatsAvailable = Number(values.seatsAvailable)
    onSubmit(payload)
  }

  function renderError(field: keyof EventFormValues) {
    const error = fieldErrors[field]
    return error ? (
      <p className="mt-1 text-sm text-red-700" id={`event-${field}-error`}>
        {error}
      </p>
    ) : null
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-slate-50 p-5">
      <h2 className="text-xl font-bold text-slate-900">
        {event ? 'Edit event' : 'Create event'}
      </h2>
      <form className="mt-5" noValidate onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">
            Event code
            <input
              aria-describedby={fieldErrors.code ? 'event-code-error' : undefined}
              aria-invalid={Boolean(fieldErrors.code)}
              className={fieldClassName}
              onChange={(inputEvent) => updateField('code', inputEvent.target.value)}
              value={values.code}
            />
            {renderError('code')}
          </label>
          <label className="text-sm font-medium text-slate-700">
            Event name
            <input
              aria-describedby={fieldErrors.name ? 'event-name-error' : undefined}
              aria-invalid={Boolean(fieldErrors.name)}
              className={fieldClassName}
              onChange={(inputEvent) => updateField('name', inputEvent.target.value)}
              value={values.name}
            />
            {renderError('name')}
          </label>
          <label className="text-sm font-medium text-slate-700">
            Venue
            <input
              aria-describedby={
                fieldErrors.venue ? 'event-venue-error' : undefined
              }
              aria-invalid={Boolean(fieldErrors.venue)}
              className={fieldClassName}
              onChange={(inputEvent) => updateField('venue', inputEvent.target.value)}
              value={values.venue}
            />
            {renderError('venue')}
          </label>
          <label className="text-sm font-medium text-slate-700">
            Category
            <input
              aria-describedby={
                fieldErrors.category ? 'event-category-error' : undefined
              }
              aria-invalid={Boolean(fieldErrors.category)}
              className={fieldClassName}
              onChange={(inputEvent) =>
                updateField('category', inputEvent.target.value)
              }
              value={values.category}
            />
            {renderError('category')}
          </label>
          <label className="text-sm font-medium text-slate-700">
            Date and time
            <input
              aria-describedby={
                fieldErrors.dateTime ? 'event-dateTime-error' : undefined
              }
              aria-invalid={Boolean(fieldErrors.dateTime)}
              className={fieldClassName}
              onChange={(inputEvent) =>
                updateField('dateTime', inputEvent.target.value)
              }
              type="datetime-local"
              value={values.dateTime}
              step="1"
            />
            {renderError('dateTime')}
          </label>
          <label className="text-sm font-medium text-slate-700">
            Price (dollars)
            <input
              aria-describedby={
                fieldErrors.price ? 'event-price-error' : undefined
              }
              aria-invalid={Boolean(fieldErrors.price)}
              className={fieldClassName}
              min="0"
              onChange={(inputEvent) => updateField('price', inputEvent.target.value)}
              step="0.01"
              type="number"
              value={values.price}
            />
            {renderError('price')}
          </label>
          {!event && (
            <label className="text-sm font-medium text-slate-700">
              Seats available
              <input
                aria-describedby={
                  fieldErrors.seatsAvailable
                    ? 'event-seatsAvailable-error'
                    : undefined
                }
                aria-invalid={Boolean(fieldErrors.seatsAvailable)}
                className={fieldClassName}
                min="0"
                onChange={(inputEvent) =>
                  updateField('seatsAvailable', inputEvent.target.value)
                }
                step="1"
                type="number"
                value={values.seatsAvailable}
              />
              {renderError('seatsAvailable')}
            </label>
          )}
        </div>

        {serverError && (
          <p
            className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800"
            role="alert"
          >
            {serverError}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            className="rounded-lg border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            disabled={isSubmitting}
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
          <button
            className="rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting
              ? event
                ? 'Saving...'
                : 'Creating...'
              : event
                ? 'Save changes'
                : 'Create event'}
          </button>
        </div>
      </form>
    </section>
  )
}
