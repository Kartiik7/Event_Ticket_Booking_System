interface ConfirmDialogProps {
  eventName: string
  errorMessage: string
  isSubmitting: boolean
  onClose: () => void
  onConfirm: () => void
}

export function ConfirmDialog({
  eventName,
  errorMessage,
  isSubmitting,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <section
        aria-labelledby="cancel-dialog-title"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        role="dialog"
      >
        <h2
          className="text-xl font-bold text-slate-900"
          id="cancel-dialog-title"
        >
          Confirm cancellation
        </h2>
        <p className="mt-3 text-sm text-slate-600">
          Cancel your booking for <span className="font-semibold">{eventName}</span>?
          The tickets will be returned to the event.
        </p>

        {errorMessage && (
          <p
            className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800"
            role="alert"
          >
            {errorMessage}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            className="rounded-lg border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
            disabled={isSubmitting}
            onClick={onClose}
            type="button"
          >
            Keep booking
          </button>
          <button
            className="rounded-lg bg-red-600 px-4 py-2.5 font-semibold text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            onClick={onConfirm}
            type="button"
          >
            {isSubmitting ? 'Cancelling...' : 'Confirm cancellation'}
          </button>
        </div>
      </section>
    </div>
  )
}
