import { useState, type FormEvent } from 'react'

interface AddSeatsFormProps {
  isSubmitting: boolean
  serverError: string
  onCancel: () => void
  onSubmit: (seats: number) => void
}

export function AddSeatsForm({
  isSubmitting,
  serverError,
  onCancel,
  onSubmit,
}: AddSeatsFormProps) {
  const [seats, setSeats] = useState('')
  const [validationError, setValidationError] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = Number(seats)
    if (seats.trim() === '' || !Number.isInteger(value) || value < 1) {
      setValidationError('Enter a whole number of seats (at least 1)')
      return
    }

    setValidationError('')
    onSubmit(value)
  }

  return (
    <form className="flex flex-col gap-3 sm:flex-row sm:items-end" noValidate onSubmit={handleSubmit}>
      <label className="text-sm font-medium text-slate-700">
        Seats to add
        <input
          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm sm:w-40"
          min="1"
          onChange={(event) => setSeats(event.target.value)}
          step="1"
          type="number"
          value={seats}
        />
      </label>
      <div className="flex gap-2">
        <button
          className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? 'Adding...' : 'Add seats'}
        </button>
        <button
          className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 disabled:opacity-60"
          disabled={isSubmitting}
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
      </div>
      {(validationError || serverError) && (
        <p className="text-sm text-red-700" role="alert">
          {validationError || serverError}
        </p>
      )}
    </form>
  )
}
