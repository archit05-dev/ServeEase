const STATUS_STYLES = {
  OPEN: 'bg-amber-50 text-amber-800 border-amber-200',
  UNDER_REVIEW: 'bg-blue-50 text-blue-800 border-blue-200',
  RESOLVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200'
}

const STATUS_LABELS = {
  OPEN: 'Open',
  UNDER_REVIEW: 'Under Review',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected'
}

function ComplaintStatusBadge({ status }) {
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

export default ComplaintStatusBadge
