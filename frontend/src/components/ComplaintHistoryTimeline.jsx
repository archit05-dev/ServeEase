import ComplaintStatusBadge from './ComplaintStatusBadge'

const EVENT_LABELS = {
  COMPLAINT_SUBMITTED: 'Complaint submitted',
  MOVED_UNDER_REVIEW: 'Moved under review',
  COMPLAINT_RESOLVED: 'Complaint resolved',
  COMPLAINT_REJECTED: 'Complaint rejected'
}

function formatDateTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  })
}

function ComplaintHistoryTimeline({ history = [] }) {
  if (!history.length) {
    return (
      <p className="text-sm text-muted">No history entries recorded yet.</p>
    )
  }

  return (
    <ol className="space-y-4 border-l-2 border-border pl-4 ml-1">
      {history.map((entry, idx) => (
        <li key={`${entry.event}-${entry.timestamp}-${idx}`} className="relative">
          <span className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-primary ring-4 ring-white" />
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-charcoal">
              {EVENT_LABELS[entry.event] || entry.event}
            </p>
            {entry.status && <ComplaintStatusBadge status={entry.status} />}
          </div>
          {entry.note && (
            <p className="text-sm text-muted mt-1 leading-relaxed">
              {entry.note}
            </p>
          )}
          <p className="text-xs text-muted mt-1">
            {entry.actorName || entry.actorRole || 'System'}
            {entry.actorRole ? ` (${entry.actorRole})` : ''} ·{' '}
            {formatDateTime(entry.timestamp)}
          </p>
        </li>
      ))}
    </ol>
  )
}

export default ComplaintHistoryTimeline
