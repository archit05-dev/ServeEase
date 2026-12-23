import { useState } from 'react'
import BookingStatusBadge from './BookingStatusBadge'
import Button from './Button'
import { bookingService } from '../services/bookingService'

const TRANSITION_LABELS = {
  ACCEPTED: 'Accept',
  REJECTED: 'Reject',
  IN_PROGRESS: 'Start Job',
  CANCELLED: 'Cancel',
  COMPLETED: 'Mark Completed'
}

const REASON_REQUIRED_STATUSES = new Set(['REJECTED', 'CANCELLED'])

function ProviderBookingCard({ booking, onUpdateStatus }) {
  const allowed = bookingService.getAllowedProviderTransitions(booking.status)
  const [reasonAction, setReasonAction] = useState('')
  const [reason, setReason] = useState('')
  const [localError, setLocalError] = useState('')
  const [isUpdating, setIsUpdating] = useState(false)

  const timeRange = `${bookingService.formatTime(booking.startTime)} – ${bookingService.formatTime(booking.endTime)}`

  const triggerStatus = async (nextStatus, suppliedReason = '') => {
    setLocalError('')
    setIsUpdating(true)

    try {
      const result = await onUpdateStatus({
        bookingId: booking.id,
        nextStatus,
        reason: suppliedReason
      })

      if (!result.ok) {
        setLocalError(result.error)
        return
      }

      setReasonAction('')
      setReason('')
    } catch (err) {
      setLocalError(err?.message || 'Unable to update booking status.')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleActionClick = (nextStatus) => {
    setLocalError('')
    if (REASON_REQUIRED_STATUSES.has(nextStatus)) {
      setReasonAction(nextStatus)
      setReason('')
      return
    }
    triggerStatus(nextStatus)
  }

  const handleReasonSubmit = (e) => {
    e.preventDefault()
    if (!reason.trim()) {
      setLocalError('Please provide a reason before continuing.')
      return
    }
    triggerStatus(reasonAction, reason)
  }

  return (
    <article className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-mono text-muted">{booking.id}</p>
          <h3 className="text-lg font-semibold text-charcoal">
            {booking.serviceName}
          </h3>
          <p className="text-sm text-primary font-medium">
            Customer: {booking.customerName}
          </p>
        </div>
        <BookingStatusBadge status={booking.status} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm bg-off-white border border-border rounded-xl p-3.5">
        <div>
          <p className="text-xs text-muted">Date</p>
          <p className="font-medium text-charcoal">{booking.date}</p>
        </div>
        <div>
          <p className="text-xs text-muted">Time</p>
          <p className="font-medium text-charcoal">{timeRange}</p>
        </div>
        <div>
          <p className="text-xs text-muted">Price snapshot</p>
          <p className="font-bold text-charcoal">
            ₹{Number(booking.priceSnapshot || 0).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {booking.note && (
        <p className="text-sm text-charcoal">
          <span className="font-medium text-muted">Customer note: </span>
          {booking.note}
        </p>
      )}

      {(booking.rejectionReason || booking.cancellationReason) && (
        <p className="text-sm text-muted bg-off-white border border-border rounded-lg px-3.5 py-2.5">
          <span className="font-medium text-charcoal">
            {booking.rejectionReason ? 'Rejection reason: ' : 'Cancellation reason: '}
          </span>
          {booking.rejectionReason || booking.cancellationReason}
        </p>
      )}

      {localError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {localError}
        </div>
      )}

      {reasonAction ? (
        <form
          onSubmit={handleReasonSubmit}
          className="border-t border-border pt-4 space-y-3"
        >
          <label
            htmlFor={`reason-${booking.id}`}
            className="block text-sm font-medium text-charcoal"
          >
            Reason required to{' '}
            {reasonAction === 'REJECTED' ? 'reject' : 'cancel'} this booking
          </label>
          <textarea
            id={`reason-${booking.id}`}
            rows={2}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              if (localError) setLocalError('')
            }}
            placeholder="Explain briefly why this booking cannot proceed..."
            className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              size="sm"
              disabled={isUpdating}
              className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-60"
            >
              {isUpdating
                ? 'Updating...'
                : `Confirm ${reasonAction === 'REJECTED' ? 'Reject' : 'Cancel'}`}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setReasonAction('')
                setReason('')
                setLocalError('')
              }}
            >
              Back
            </Button>
          </div>
        </form>
      ) : (
        allowed.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
            {allowed.map((nextStatus) => {
              const isDestructive = REASON_REQUIRED_STATUSES.has(nextStatus)
              return (
                <Button
                  key={nextStatus}
                  type="button"
                  size="sm"
                  variant={isDestructive ? 'secondary' : 'primary'}
                  disabled={isUpdating}
                  onClick={() => handleActionClick(nextStatus)}
                  className={
                    isDestructive
                      ? 'border-red-200 text-red-700 hover:border-red-400 hover:text-red-800'
                      : ''
                  }
                >
                  {isUpdating ? 'Updating...' : TRANSITION_LABELS[nextStatus]}
                </Button>
              )
            })}
          </div>
        )
      )}
    </article>
  )
}

export default ProviderBookingCard
