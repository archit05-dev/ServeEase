import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Button from '../components/Button'
import TimeSlotPicker from '../components/TimeSlotPicker'
import BookingSummaryCard from '../components/BookingSummaryCard'
import { serviceService } from '../services/serviceService'
import { bookingService } from '../services/bookingService'
import { authService } from '../services/authService'

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
]

const MAX_NOTE_LENGTH = 300

function BookService() {
  const { serviceId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const submittingRef = useRef(false)

  const todayKey = bookingService.getTodayDateKey()

  const [service, setService] = useState(null)
  const [isLoadingService, setIsLoadingService] = useState(true)
  const [serviceError, setServiceError] = useState('')
  const [currentUser, setCurrentUser] = useState(null)

  const [selectedDate, setSelectedDate] = useState(todayKey)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [note, setNote] = useState('')

  const [slots, setSlots] = useState([])
  const [isLoadingSlots, setIsLoadingSlots] = useState(false)
  const [slotsError, setSlotsError] = useState('')
  const [isDayOff, setIsDayOff] = useState(false)
  const [dayName, setDayName] = useState('')

  const [validationError, setValidationError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [confirmedBooking, setConfirmedBooking] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function loadInitialData() {
      setIsLoadingService(true)
      setServiceError('')

      try {
        const [serviceData, userData] = await Promise.all([
          serviceService.getServiceById(serviceId),
          authService.getCurrentUser()
        ])

        if (!cancelled) {
          setService(serviceData)
          setCurrentUser(userData)
        }
      } catch (err) {
        if (!cancelled) {
          setServiceError(
            err?.message || 'Unable to load booking details right now.'
          )
        }
      } finally {
        if (!cancelled) {
          setIsLoadingService(false)
        }
      }
    }

    loadInitialData()

    return () => {
      cancelled = true
    }
  }, [serviceId])

  useEffect(() => {
    if (isLoadingService) return

    if (!currentUser) return

    if (currentUser.accountType === 'PROVIDER') {
      navigate('/provider/dashboard', { replace: true })
    } else if (currentUser.accountType === 'ADMIN') {
      navigate('/admin/dashboard', { replace: true })
    }
  }, [currentUser, isLoadingService, navigate])

  useEffect(() => {
    if (!service || !service.isActive || !selectedDate || confirmedBooking) {
      return
    }

    let cancelled = false

    async function loadSlots() {
      setIsLoadingSlots(true)
      setSlotsError('')
      setSelectedSlot(null)

      try {
        const result = await bookingService.getAvailableSlots({
          serviceId: service.id,
          date: selectedDate
        })

        if (cancelled) {
          return
        }

        if (!result.ok) {
          setSlots([])
          setIsDayOff(false)
          setSlotsError(result.error)
          return
        }

        setSlots(result.slots)
        setIsDayOff(result.isDayOff)
        setDayName(result.dayName)
      } catch (err) {
        if (!cancelled) {
          setSlots([])
          setIsDayOff(false)
          setSlotsError(err?.message || 'Unable to load available time slots.')
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSlots(false)
        }
      }
    }

    loadSlots()

    return () => {
      cancelled = true
    }
  }, [service, selectedDate, confirmedBooking])

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value)
    setSelectedSlot(null)
    setValidationError('')
    setSubmitError('')
  }

  const handleSlotSelect = (slot) => {
    setSelectedSlot(slot)
    setValidationError('')
    setSubmitError('')
  }

  const handleNoteChange = (e) => {
    setNote(e.target.value.slice(0, MAX_NOTE_LENGTH))
  }

  const redirectToLogin = () => {
    navigate('/login', {
      state: {
        from: location.pathname
      }
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (submittingRef.current) {
      return
    }

    setValidationError('')
    setSubmitError('')

    if (!currentUser) {
      redirectToLogin()
      return
    }

    if (currentUser.accountType !== 'CUSTOMER') {
      navigate(
        currentUser.accountType === 'PROVIDER'
          ? '/provider/dashboard'
          : '/',
        { replace: true }
      )
      return
    }

    if (!selectedDate) {
      setValidationError('Please select a booking date.')
      return
    }

    if (selectedDate < todayKey) {
      setValidationError('Bookings cannot be made for a past date.')
      return
    }

    if (isDayOff) {
      setValidationError(
        `This provider is off on ${dayName}s. Please select another date.`
      )
      return
    }

    if (!selectedSlot) {
      setValidationError('Please select an available time slot.')
      return
    }

    submittingRef.current = true
    setIsSubmitting(true)

    try {
      const result = await bookingService.createBooking({
        customerId: currentUser.id,
        serviceId: service.id,
        date: selectedDate,
        startTime: selectedSlot.startTime,
        note
      })

      if (!result.ok) {
        if (result.code === 'UNAUTHENTICATED') {
          redirectToLogin()
          return
        }
        setSubmitError(result.error)
        return
      }

      setConfirmedBooking(result.booking)
    } catch (err) {
      setSubmitError(
        err?.message || 'Unable to confirm your booking. Please try again.'
      )
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  const formatDaysOff = (daysOff = []) => {
    if (!daysOff.length) {
      return 'Open every day'
    }
    return `Off: ${daysOff.map((day) => WEEKDAY_NAMES[day]).join(', ')}`
  }

  return (
    <div className="min-h-screen bg-off-white flex flex-col">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-10">
          <Link
            to={service ? `/services/${service.id}` : '/services'}
            className="inline-flex items-center text-sm font-medium text-muted hover:text-primary transition-colors"
          >
            ← {service ? 'Back to service details' : 'Back to services'}
          </Link>

          {isLoadingService ? (
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8 animate-pulse">
              <div className="lg:col-span-2 h-96 rounded-2xl bg-sage" />
              <div className="h-80 rounded-2xl bg-sage" />
            </div>
          ) : serviceError ? (
            <div
              role="alert"
              className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-10 text-center"
            >
              <h1 className="text-xl font-bold text-red-800">
                Could not load booking page
              </h1>
              <p className="text-sm text-red-700 mt-2">{serviceError}</p>
              <Button to="/services" variant="secondary" size="sm" className="mt-6">
                Back to Browse Services
              </Button>
            </div>
          ) : !service ? (
            <div className="mt-8 rounded-2xl border border-border bg-white p-12 text-center">
              <p className="text-primary text-sm font-semibold uppercase tracking-wide">
                Service not found
              </p>
              <h1 className="text-2xl font-bold text-charcoal mt-2">
                We couldn&apos;t find this service
              </h1>
              <p className="text-sm text-muted mt-2 max-w-md mx-auto">
                The service you tried to book does not exist or is no longer
                available.
              </p>
              <Button to="/services" variant="primary" size="sm" className="mt-6">
                Browse all services
              </Button>
            </div>
          ) : !service.isActive ? (
            <div className="mt-8 rounded-2xl border border-border bg-white p-12 text-center">
              <p className="text-primary text-sm font-semibold uppercase tracking-wide">
                Unavailable
              </p>
              <h1 className="text-2xl font-bold text-charcoal mt-2">
                This service is currently inactive
              </h1>
              <p className="text-sm text-muted mt-2 max-w-md mx-auto">
                {service.name} is temporarily paused and not accepting new
                bookings. Please explore other services.
              </p>
              <Button to="/services" variant="primary" size="sm" className="mt-6">
                Browse other services
              </Button>
            </div>
          ) : confirmedBooking ? (
            <div className="mt-8 max-w-2xl mx-auto space-y-6">
              <div className="rounded-2xl border border-primary/20 bg-sage p-6 sm:p-8 text-center">
                <div className="mx-auto w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center text-xl font-bold">
                  ✓
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary mt-4">
                  Booking Request Sent
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold text-charcoal mt-2">
                  Your booking is requested
                </h1>
                <p className="text-sm text-muted mt-2 max-w-md mx-auto leading-relaxed">
                  We&apos;ve saved your request and notified{' '}
                  <span className="font-medium text-charcoal">
                    {confirmedBooking.providerName}
                  </span>
                  . Your booking is currently awaiting provider confirmation.
                </p>
              </div>

              <BookingSummaryCard
                bookingId={confirmedBooking.id}
                status={confirmedBooking.status}
                serviceName={confirmedBooking.serviceName}
                providerName={confirmedBooking.providerName}
                location={confirmedBooking.location}
                duration={confirmedBooking.duration}
                date={confirmedBooking.date}
                timeRange={`${bookingService.formatTime(confirmedBooking.startTime)} – ${bookingService.formatTime(confirmedBooking.endTime)}`}
                price={confirmedBooking.priceSnapshot}
                note={confirmedBooking.note}
              >
                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <Button to="/services" variant="primary" fullWidth>
                    Browse more services
                  </Button>
                  <Button to="/" variant="secondary" fullWidth>
                    Back to Home
                  </Button>
                </div>
              </BookingSummaryCard>
            </div>
          ) : (
            <div className="mt-8">
              <div className="mb-8">
                <p className="text-primary font-semibold text-xs uppercase tracking-wider">
                  Book Service
                </p>
                <h1 className="text-3xl md:text-4xl font-bold text-charcoal mt-2">
                  Schedule your appointment
                </h1>
                <p className="text-muted mt-2">
                  Choose a convenient date and time slot with{' '}
                  <span className="font-medium text-charcoal">
                    {service.providerName}
                  </span>
                  .
                </p>
              </div>

              {!currentUser && (
                <div className="mb-8 rounded-xl border border-primary/20 bg-sage px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <p className="text-sm text-charcoal">
                    You&apos;ll need to{' '}
                    <span className="font-semibold">log in</span> before
                    confirming your booking. Your intended booking page will be
                    saved.
                  </p>
                  <Button variant="primary" size="sm" onClick={redirectToLogin}>
                    Log in to continue
                  </Button>
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                noValidate
                className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start"
              >
                {/* Left: Service Info, Date, Slot, Note */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Provider & Working Hours Info */}
                  <section className="bg-white border border-border rounded-2xl p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <img
                        src={service.image}
                        alt={service.name}
                        className="w-full sm:w-28 h-28 object-cover rounded-xl bg-sage shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sage border border-primary/15 text-xs font-medium text-primary">
                          {service.category}
                        </span>
                        <h2 className="text-xl font-semibold text-charcoal mt-2">
                          {service.name}
                        </h2>
                        <p className="text-sm text-muted mt-1">
                          {service.providerName} · {service.location} ·{' '}
                          {service.duration}
                        </p>
                        <p className="text-xs text-muted mt-2">
                          Working hours:{' '}
                          <span className="font-medium text-charcoal">
                            {bookingService.formatTime(
                              service.providerWorkingHours.start
                            )}{' '}
                            –{' '}
                            {bookingService.formatTime(
                              service.providerWorkingHours.end
                            )}
                          </span>{' '}
                          · {formatDaysOff(service.providerDaysOff)}
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Date Selection */}
                  <section className="bg-white border border-border rounded-2xl p-6 space-y-4">
                    <div>
                      <h2 className="text-lg font-semibold text-charcoal">
                        1. Select a date
                      </h2>
                      <p className="text-sm text-muted mt-1">
                        Past dates cannot be booked.
                      </p>
                    </div>

                    <div className="max-w-xs">
                      <label
                        htmlFor="booking-date"
                        className="block text-sm font-medium text-charcoal mb-2"
                      >
                        Booking date
                      </label>
                      <input
                        id="booking-date"
                        type="date"
                        value={selectedDate}
                        min={todayKey}
                        onChange={handleDateChange}
                        className="w-full px-4 py-3 rounded-lg border border-border bg-white text-charcoal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-colors"
                      />
                    </div>
                  </section>

                  {/* Time Slot Selection */}
                  <section className="bg-white border border-border rounded-2xl p-6 space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-semibold text-charcoal">
                          2. Choose an available time slot
                        </h2>
                        <p className="text-sm text-muted mt-1">
                          Each slot fits the full {service.duration} duration
                          within provider working hours.
                        </p>
                      </div>
                      {selectedSlot && (
                        <span className="text-xs font-semibold text-primary">
                          Selected: {selectedSlot.label}
                        </span>
                      )}
                    </div>

                    <TimeSlotPicker
                      slots={slots}
                      selectedStartTime={selectedSlot?.startTime || ''}
                      onSelect={handleSlotSelect}
                      isLoading={isLoadingSlots}
                      isDayOff={isDayOff}
                      dayName={dayName}
                      error={slotsError}
                    />
                  </section>

                  {/* Optional Note */}
                  <section className="bg-white border border-border rounded-2xl p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="booking-note"
                        className="text-lg font-semibold text-charcoal"
                      >
                        3. Optional note for the provider
                      </label>
                      <span className="text-xs text-muted">
                        {note.length}/{MAX_NOTE_LENGTH}
                      </span>
                    </div>
                    <p className="text-sm text-muted">
                      Share access instructions, parking details, or a brief
                      description of the issue.
                    </p>
                    <textarea
                      id="booking-note"
                      rows={3}
                      value={note}
                      onChange={handleNoteChange}
                      placeholder="e.g. Ring the flat 3B bell. Slight leak under the kitchen sink."
                      className="w-full px-4 py-3 rounded-lg border border-border bg-white text-charcoal placeholder:text-muted/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-colors resize-y"
                    />
                  </section>
                </div>

                {/* Right: Summary & Confirmation */}
                <aside className="lg:sticky lg:top-24 space-y-4">
                  <BookingSummaryCard
                    serviceName={service.name}
                    providerName={service.providerName}
                    category={service.category}
                    location={service.location}
                    duration={service.duration}
                    date={selectedDate}
                    timeRange={selectedSlot?.label || ''}
                    price={service.price}
                  >
                    {validationError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                      >
                        {validationError}
                      </div>
                    )}

                    {submitError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                      >
                        {submitError}
                      </div>
                    )}

                    <Button
                      type="submit"
                      variant="primary"
                      fullWidth
                      disabled={isSubmitting}
                      className="disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {!currentUser
                        ? 'Log in to Confirm Booking'
                        : isSubmitting
                          ? 'Confirming booking...'
                          : 'Confirm Booking'}
                    </Button>

                    <p className="text-xs text-muted text-center leading-relaxed">
                      Your request starts as{' '}
                      <span className="font-medium text-charcoal">
                        REQUESTED
                      </span>{' '}
                      until the provider confirms.
                    </p>
                  </BookingSummaryCard>
                </aside>
              </form>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default BookService
