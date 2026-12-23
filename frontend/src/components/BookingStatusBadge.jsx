const STATUS_STYLES = {
  REQUESTED: 'bg-amber-50 text-amber-800 border-amber-200',
  ACCEPTED: 'bg-sage text-primary border-primary/25',
  IN_PROGRESS: 'bg-blue-50 text-blue-800 border-blue-200',
  COMPLETED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200',
  CANCELLED: 'bg-off-white text-muted border-border'
}

const STATUS_LABELS = {
  REQUESTED: 'Requested',
  ACCEPTED: 'Accepted',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled'
}

function BookingStatusBadge({ status }) {
  const styleClass =
    STATUS_STYLES[status] || 'bg-off-white text-charcoal border-border'
  const label = STATUS_LABELS[status] || status

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold whitespace-nowrap ${styleClass}`}
    >
      {label}
    </span>
  )
}

export default BookingStatusBadge
