import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Button from '../components/Button'
import BookingStatusBadge from '../components/BookingStatusBadge'
import ComplaintStatusBadge from '../components/ComplaintStatusBadge'
import ComplaintHistoryTimeline from '../components/ComplaintHistoryTimeline'
import { authService } from '../services/authService'
import { bookingService } from '../services/bookingService'
import { complaintService } from '../services/complaintService'

const MAX_REASON_LENGTH = 250

function CustomerBookingDetail() {
  const { bookingId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const complaintSubmittingRef = useRef(false)

  const complaintLimits = complaintService.getLimits()
  const complaintCategories = complaintService.getCategories()

  const [currentUser, setCurrentUser] = useState(null)
  const [booking, setBooking] = useState(null)
  const [complaint, setComplaint] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState({ code: '', message: '' })

  const [showCancelForm, setShowCancelForm] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [isCancelling, setIsCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')
  const [cancelSuccess, setCancelSuccess] = useState(false)

  // Complaint submission state
  const [showComplaintForm, setShowComplaintForm] = useState(false)
  const [complaintForm, setComplaintForm] = useState({
    category: 'SERVICE_QUALITY',
    subject: '',
    description: ''
  })
  const [complaintError, setComplaintError] = useState('')
  const [complaintSuccess, setComplaintSuccess] = useState(false)
  const [isSubmittingComplaint, setIsSubmittingComplaint] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadData() {
      setIsLoading(true)
      setLoadError({ code: '', message: '' })

      const user = await authService.getCurrentUser()

      if (cancelled) {
        return
      }

      if (!user) {
        navigate('/login', {
          replace: true,
          state: { from: location.pathname }
        })
        return
      }

      setCurrentUser(user)

      if (user.accountType !== 'CUSTOMER') {
        setIsLoading(false)
        return
      }

      try {
        const result = await bookingService.getBookingByIdForCustomer({
          bookingId,
          customerId: user.id
        })

        if (cancelled) {
          return
        }

        if (!result.ok) {
          setBooking(null)
          setComplaint(null)
          setLoadError({ code: result.code, message: result.error })
        } else {
          setBooking(result.booking)

          const complaintRes =
            await complaintService.getComplaintByBookingForCustomer({
              actor: user,
              bookingId: result.booking.id
            })

          if (!cancelled && complaintRes.ok) {
            setComplaint(complaintRes.complaint)
          }
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError({
            code: 'ERROR',
            message: err?.message || 'Unable to load booking details.'
          })
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadData()

    return () => {
      cancelled = true
    }
  }, [bookingId, navigate, location.pathname])

  const handleConfirmCancel = async (e) => {
    e.preventDefault()
    if (!currentUser || !booking || isCancelling) {
      return
    }

    setCancelError('')
    setIsCancelling(true)

    try {
      const result = await bookingService.cancelBookingByCustomer({
        bookingId: booking.id,
        customerId: currentUser.id,
        reason: cancelReason
      })

      if (!result.ok) {
        setCancelError(result.error)
        return
      }

      setBooking(result.booking)
      setShowCancelForm(false)
      setCancelReason('')
      setCancelSuccess(true)
    } catch (err) {
      setCancelError(
        err?.message || 'Unable to cancel this booking. Please try again.'
      )
    } finally {
      setIsCancelling(false)
    }
  }

  const handleSubmitComplaint = async (e) => {
    e.preventDefault()
    if (!currentUser || !booking || complaintSubmittingRef.current) {
      return
    }

    setComplaintError('')

    const trimmedSubject = complaintForm.subject.trim()
    const trimmedDescription = complaintForm.description.trim()

    if (!trimmedSubject) {
      setComplaintError('Please enter a subject for your complaint.')
      return
    }

    if (!trimmedDescription) {
      setComplaintError('Please describe the issue in detail.')
      return
    }

    complaintSubmittingRef.current = true
    setIsSubmittingComplaint(true)

    try {
      const result = await complaintService.createComplaint({
        actor: currentUser,
        bookingId: booking.id,
        category: complaintForm.category,
        subject: trimmedSubject,
        description: trimmedDescription
      })

      if (!result.ok) {
        setComplaintError(result.error)
        return
      }

      setComplaint(result.complaint)
      setShowComplaintForm(false)
      setComplaintForm({
        category: 'SERVICE_QUALITY',
        subject: '',
        description: ''
      })
      setComplaintSuccess(true)
    } catch (err) {
      setComplaintError(
        err?.message || 'Unable to submit your complaint. Please try again.'
      )
    } finally {
      complaintSubmittingRef.current = false
      setIsSubmittingComplaint(false)
    }
  }

  const canCancel = booking ? bookingService.canCustomerCancel(booking.status) : false
  const isComplaintEligible = booking
    ? complaintService.isBookingEligible(booking.status)
    : false

  return (
    <div className="min-h-screen bg-off-white flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-10">
        <Link
          to="/dashboard"
          className="inline-flex items-center text-sm font-medium text-muted hover:text-primary transition-colors"
        >
          ← Back to dashboard
        </Link>

        {isLoading ? (
          <div className="mt-8 animate-pulse space-y-5">
            <div className="h-10 bg-sage rounded w-1/2" />
            <div className="h-72 bg-sage rounded-2xl" />
          </div>
        ) : currentUser && currentUser.accountType !== 'CUSTOMER' ? (
          <div className="mt-8 bg-white border border-border rounded-2xl p-10 text-center">
            <p className="text-primary text-xs font-semibold uppercase tracking-wider">
              Access Restricted
            </p>
            <h1 className="text-2xl font-bold text-charcoal mt-2">
              Customer account required
            </h1>
            <p className="text-sm text-muted mt-2 max-w-md mx-auto">
              Only customers can view customer booking details.
            </p>
            <Button to="/" variant="primary" size="sm" className="mt-6">
              Back to Home
            </Button>
          </div>
        ) : loadError.message ? (
          <div className="mt-8 bg-white border border-border rounded-2xl p-10 text-center">
            <p className="text-primary text-xs font-semibold uppercase tracking-wider">
              {loadError.code === 'FORBIDDEN' ? 'Access Denied' : 'Not Found'}
            </p>
            <h1 className="text-2xl font-bold text-charcoal mt-2">
              {loadError.code === 'FORBIDDEN'
                ? 'Booking unavailable'
                : 'Booking not found'}
            </h1>
            <p className="text-sm text-muted mt-2 max-w-md mx-auto">
              {loadError.message}
            </p>
            <Button to="/dashboard" variant="primary" size="sm" className="mt-6">
              Return to Dashboard
            </Button>
          </div>
        ) : (
          booking && (
            <div className="mt-8 space-y-6">
              {cancelSuccess && (
                <div
                  role="status"
                  className="rounded-xl border border-primary/20 bg-sage px-5 py-4 text-sm text-charcoal"
                >
                  <span className="font-semibold text-primary">
                    Booking cancelled.
                  </span>{' '}
                  This time slot has been released and is now available again.
                </div>
              )}

              {complaintSuccess && (
                <div
                  role="status"
                  className="rounded-xl border border-primary/20 bg-sage px-5 py-4 text-sm text-charcoal"
                >
                  <span className="font-semibold text-primary">
                    Complaint submitted.
                  </span>{' '}
                  Our admin team will review your report and respond shortly.
                </div>
              )}

              {/* Header Card */}
              <div className="bg-white border border-border rounded-2xl p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-border">
                  <div>
                    <p className="text-xs font-mono text-muted">
                      Booking ID: {booking.id}
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-bold text-charcoal mt-2">
                      {booking.serviceName}
                    </h1>
                    <p className="text-sm text-primary font-medium mt-1">
                      {booking.providerName}
                    </p>
                  </div>
                  <BookingStatusBadge status={booking.status} />
                </div>

                {/* Service Preview */}
                <div className="mt-6 flex flex-col sm:flex-row gap-5">
                  <img
                    src={booking.serviceImage}
                    alt={booking.serviceName}
                    className="w-full sm:w-40 h-40 rounded-xl object-cover bg-sage shrink-0"
                  />
                  <div className="flex-1 space-y-3">
                    {booking.serviceDescription && (
                      <p className="text-sm text-muted leading-relaxed">
                        {booking.serviceDescription}
                      </p>
                    )}
                    <dl className="grid grid-cols-2 gap-4 pt-2 text-sm">
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-muted">
                          Date
                        </dt>
                        <dd className="font-medium text-charcoal mt-0.5">
                          {booking.date}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-muted">
                          Time
                        </dt>
                        <dd className="font-medium text-charcoal mt-0.5">
                          {bookingService.formatTime(booking.startTime)} –{' '}
                          {bookingService.formatTime(booking.endTime)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-muted">
                          Duration
                        </dt>
                        <dd className="font-medium text-charcoal mt-0.5">
                          {booking.duration || `${booking.durationMinutes} mins`}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-muted">
                          Location
                        </dt>
                        <dd className="font-medium text-charcoal mt-0.5">
                          {booking.location || '—'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                {/* Provider & Price */}
                <div className="mt-6 pt-6 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Provider Details
                    </p>
                    <p className="font-semibold text-charcoal mt-1.5">
                      {booking.providerName}
                    </p>
                    <p className="text-muted mt-0.5">
                      {booking.providerExperience}
                      {booking.providerRating
                        ? ` · ${booking.providerRating.toFixed(1)} ★`
                        : ''}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Price Snapshot
                    </p>
                    <p className="text-2xl font-bold text-charcoal mt-1">
                      ₹{Number(booking.priceSnapshot || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                {booking.note && (
                  <div className="mt-6 pt-6 border-t border-border">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Your Note
                    </p>
                    <p className="text-sm text-charcoal mt-1.5 leading-relaxed">
                      {booking.note}
                    </p>
                  </div>
                )}

                {booking.status === 'CANCELLED' && (
                  <div className="mt-6 rounded-xl border border-border bg-off-white p-4 text-sm">
                    <p className="font-semibold text-charcoal">
                      Cancellation Details
                    </p>
                    <p className="text-muted mt-1">
                      {booking.cancellationReason
                        ? `Reason: ${booking.cancellationReason}`
                        : 'No cancellation reason provided.'}
                    </p>
                  </div>
                )}
              </div>

              {/* Cancellation Section */}
              {canCancel && (
                <div className="bg-white border border-border rounded-2xl p-6">
                  {!showCancelForm ? (
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div>
                        <h2 className="text-base font-semibold text-charcoal">
                          Need to cancel this booking?
                        </h2>
                        <p className="text-sm text-muted mt-1">
                          Eligible bookings in{' '}
                          <span className="font-medium text-charcoal">
                            {booking.status}
                          </span>{' '}
                          status can be cancelled and their time slot will be
                          released.
                        </p>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setShowCancelForm(true)
                          setCancelError('')
                        }}
                        className="border-red-200 text-red-700 hover:border-red-400 hover:text-red-800 shrink-0"
                      >
                        Cancel Booking
                      </Button>
                    </div>
                  ) : (
                    <form onSubmit={handleConfirmCancel} className="space-y-4">
                      <div>
                        <h2 className="text-base font-semibold text-charcoal">
                          Confirm cancellation
                        </h2>
                        <p className="text-sm text-muted mt-1">
                          Are you sure you want to cancel this booking? This
                          action cannot be undone.
                        </p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="cancel-reason"
                            className="text-sm font-medium text-charcoal"
                          >
                            Reason (optional)
                          </label>
                          <span className="text-xs text-muted">
                            {cancelReason.length}/{MAX_REASON_LENGTH}
                          </span>
                        </div>
                        <textarea
                          id="cancel-reason"
                          rows={2}
                          value={cancelReason}
                          onChange={(e) =>
                            setCancelReason(
                              e.target.value.slice(0, MAX_REASON_LENGTH)
                            )
                          }
                          placeholder="e.g. Change of plans or scheduling conflict."
                          className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal placeholder:text-muted/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 resize-y"
                        />
                      </div>

                      {cancelError && (
                        <div
                          role="alert"
                          className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
                        >
                          {cancelError}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3">
                        <Button
                          type="submit"
                          size="sm"
                          disabled={isCancelling}
                          className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {isCancelling
                            ? 'Cancelling...'
                            : 'Confirm Cancellation'}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setShowCancelForm(false)
                            setCancelReason('')
                            setCancelError('')
                          }}
                        >
                          Keep Booking
                        </Button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* Existing Complaint Display (Immutable) */}
              {complaint && (
                <section className="bg-white border border-border rounded-2xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border">
                    <div>
                      <p className="text-xs font-mono text-muted">
                        Complaint ID: {complaint.id}
                      </p>
                      <h2 className="text-lg font-semibold text-charcoal mt-1">
                        {complaint.subject}
                      </h2>
                      <p className="text-xs text-muted mt-1">
                        Category:{' '}
                        <span className="font-medium text-charcoal">
                          {complaintService.getCategoryLabel(complaint.category)}
                        </span>
                      </p>
                    </div>
                    <ComplaintStatusBadge status={complaint.status} />
                  </div>

                  <p className="text-sm text-charcoal leading-relaxed">
                    {complaint.description}
                  </p>

                  {complaint.adminResponse && (
                    <div className="rounded-xl bg-sage border border-primary/20 p-4 text-sm">
                      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                        Admin Response
                      </p>
                      <p className="text-charcoal mt-1.5 leading-relaxed">
                        {complaint.adminResponse}
                      </p>
                    </div>
                  )}

                  <div className="pt-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
                      Complaint History
                    </h3>
                    <ComplaintHistoryTimeline history={complaint.history} />
                  </div>
                </section>
              )}

              {/* Raise Complaint CTA / Form (Eligible Terminal Bookings Only) */}
              {!complaint && isComplaintEligible && (
                <section className="bg-white border border-border rounded-2xl p-6">
                  {!showComplaintForm ? (
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div>
                        <h2 className="text-base font-semibold text-charcoal">
                          Had an issue with this booking?
                        </h2>
                        <p className="text-sm text-muted mt-1">
                          You can submit one complaint for this{' '}
                          <span className="font-medium text-charcoal">
                            {booking.status}
                          </span>{' '}
                          booking for administrator review.
                        </p>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setShowComplaintForm(true)
                          setComplaintError('')
                        }}
                        className="shrink-0"
                      >
                        Raise a Complaint
                      </Button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitComplaint} className="space-y-4">
                      <div className="border-b border-border pb-3">
                        <h2 className="text-base font-semibold text-charcoal">
                          Raise a complaint
                        </h2>
                        <p className="text-xs text-muted mt-1">
                          Once submitted, complaints cannot be edited or
                          deleted. Only one complaint is allowed per booking.
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="complaint-category"
                          className="block text-sm font-medium text-charcoal mb-1.5"
                        >
                          Category
                        </label>
                        <select
                          id="complaint-category"
                          value={complaintForm.category}
                          onChange={(e) =>
                            setComplaintForm((prev) => ({
                              ...prev,
                              category: e.target.value
                            }))
                          }
                          className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                        >
                          {complaintCategories.map((cat) => (
                            <option key={cat.code} value={cat.code}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="complaint-subject"
                            className="text-sm font-medium text-charcoal"
                          >
                            Subject
                          </label>
                          <span className="text-xs text-muted">
                            {complaintForm.subject.length}/
                            {complaintLimits.subject}
                          </span>
                        </div>
                        <input
                          id="complaint-subject"
                          type="text"
                          value={complaintForm.subject}
                          onChange={(e) => {
                            setComplaintForm((prev) => ({
                              ...prev,
                              subject: e.target.value.slice(
                                0,
                                complaintLimits.subject
                              )
                            }))
                            if (complaintError) setComplaintError('')
                          }}
                          placeholder="Brief summary of the issue"
                          className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal placeholder:text-muted/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="complaint-description"
                            className="text-sm font-medium text-charcoal"
                          >
                            Description
                          </label>
                          <span className="text-xs text-muted">
                            {complaintForm.description.length}/
                            {complaintLimits.description}
                          </span>
                        </div>
                        <textarea
                          id="complaint-description"
                          rows={4}
                          value={complaintForm.description}
                          onChange={(e) => {
                            setComplaintForm((prev) => ({
                              ...prev,
                              description: e.target.value.slice(
                                0,
                                complaintLimits.description
                              )
                            }))
                            if (complaintError) setComplaintError('')
                          }}
                          placeholder="Share clear details so our team can investigate..."
                          className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal placeholder:text-muted/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 resize-y"
                        />
                      </div>

                      {complaintError && (
                        <div
                          role="alert"
                          className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
                        >
                          {complaintError}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3">
                        <Button
                          type="submit"
                          variant="primary"
                          size="sm"
                          disabled={isSubmittingComplaint}
                          className="disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {isSubmittingComplaint
                            ? 'Submitting...'
                            : 'Submit Complaint'}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setShowComplaintForm(false)
                            setComplaintError('')
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  )}
                </section>
              )}
            </div>
          )
        )}
      </main>

      <Footer />
    </div>
  )
}

export default CustomerBookingDetail
