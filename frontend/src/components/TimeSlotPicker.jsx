function TimeSlotPicker({
  slots,
  selectedStartTime,
  onSelect,
  isLoading,
  isDayOff,
  dayName,
  error
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 animate-pulse">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
          <div key={item} className="h-11 rounded-lg bg-sage border border-border" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
      >
        {error}
      </div>
    )
  }

  if (isDayOff) {
    return (
      <div className="rounded-xl border border-border bg-sage px-4 py-4 text-sm text-charcoal">
        <p className="font-medium">Provider day off</p>
        <p className="text-muted mt-1">
          This provider does not accept bookings on {dayName}s. Please choose
          another date.
        </p>
      </div>
    )
  }

  if (!slots || slots.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-off-white px-4 py-4 text-sm text-charcoal">
        <p className="font-medium">No available slots</p>
        <p className="text-muted mt-1">
          All time slots for this date have passed or are already booked. Please
          try a different date.
        </p>
      </div>
    )
  }

  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5"
      role="radiogroup"
      aria-label="Available time slots"
    >
      {slots.map((slot) => {
        const isSelected = selectedStartTime === slot.startTime
        return (
          <button
            key={slot.startTime}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onSelect(slot)}
            className={`px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors text-center ${
              isSelected
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-white text-charcoal hover:border-primary hover:text-primary'
            }`}
          >
            {slot.shortLabel}
          </button>
        )
      })}
    </div>
  )
}

export default TimeSlotPicker
