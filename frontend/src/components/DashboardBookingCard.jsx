import { Link } from 'react-router-dom'
import BookingStatusBadge from './BookingStatusBadge'
import { bookingService } from '../services/bookingService'

function DashboardBookingCard({ booking }) {
  const timeRange = `${bookingService.formatTime(booking.startTime)} – ${bookingService.formatTime(booking.endTime)}`

  return (
    <article className="bg-white border border-border rounded-xl p-4 sm:p-5 hover:border-primary/35 transition-colors">
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
        <img
          src={booking.serviceImage}
          alt={booking.serviceName}
          className="w-full sm:w-24 h-36 sm:h-24 rounded-lg object-cover bg-sage shrink-0"
        />

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-charcoal truncate">
                {booking.serviceName}
              </h3>
              <p className="text-sm text-primary font-medium">
                {booking.providerName}
              </p>
            </div>
            <BookingStatusBadge status={booking.status} />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-muted">
            <span>{booking.date}</span>
            <span>{timeRange}</span>
            {booking.location && <span>{booking.location}</span>}
          </div>

          <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-3">
            <p className="text-base font-bold text-charcoal">
              ₹{Number(booking.priceSnapshot || 0).toLocaleString('en-IN')}
            </p>
            <Link
              to={`/dashboard/bookings/${booking.id}`}
              className="text-sm font-semibold text-primary hover:text-primary-dark transition-colors"
            >
              View details →
            </Link>
          </div>
        </div>
      </div>
    </article>
  )
}

export default DashboardBookingCard
