function BookingSummaryCard({
  serviceName,
  providerName,
  category,
  location,
  duration,
  date,
  timeRange,
  price,
  bookingId,
  status,
  note,
  children
}) {
  return (
    <div className="bg-white border border-border rounded-2xl p-6 space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          {bookingId ? 'Confirmed Booking' : 'Booking Summary'}
        </p>
        <h2 className="text-lg font-semibold text-charcoal mt-1">
          {serviceName}
        </h2>
        <p className="text-sm text-primary font-medium mt-0.5">{providerName}</p>
      </div>

      <dl className="space-y-3 border-t border-b border-border py-4 text-sm">
        {bookingId && (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted">Booking ID</dt>
            <dd className="font-mono font-semibold text-charcoal text-right">
              {bookingId}
            </dd>
          </div>
        )}

        {status && (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted">Status</dt>
            <dd>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sage border border-primary/20 text-xs font-semibold text-primary">
                {status}
              </span>
            </dd>
          </div>
        )}

        {category && (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted">Category</dt>
            <dd className="font-medium text-charcoal">{category}</dd>
          </div>
        )}

        {location && (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted">Location</dt>
            <dd className="font-medium text-charcoal">{location}</dd>
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted">Date</dt>
          <dd className="font-medium text-charcoal">
            {date || <span className="text-muted font-normal">Not selected</span>}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted">Time</dt>
          <dd className="font-medium text-charcoal text-right">
            {timeRange || (
              <span className="text-muted font-normal">Not selected</span>
            )}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted">Duration</dt>
          <dd className="font-medium text-charcoal">{duration}</dd>
        </div>

        {note && (
          <div className="pt-2 border-t border-border/70">
            <dt className="text-muted mb-1">Customer note</dt>
            <dd className="text-charcoal text-sm leading-relaxed">{note}</dd>
          </div>
        )}
      </dl>

      <div className="flex items-baseline justify-between">
        <span className="text-sm text-muted">
          {bookingId ? 'Total price (snapshotted)' : 'Service price'}
        </span>
        <span className="text-2xl font-bold text-charcoal">
          ₹{Number(price || 0).toLocaleString('en-IN')}
        </span>
      </div>

      {children}
    </div>
  )
}

export default BookingSummaryCard
