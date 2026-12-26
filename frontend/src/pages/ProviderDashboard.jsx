import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Button from '../components/Button'
import ProviderServiceForm from '../components/ProviderServiceForm'
import ProviderBookingCard from '../components/ProviderBookingCard'
import { authService } from '../services/authService'
import { providerService } from '../services/providerService'
import { serviceService } from '../services/serviceService'
import { bookingService } from '../services/bookingService'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'services', label: 'My Services' },
  { id: 'bookings', label: 'Booking Requests' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'profile', label: 'Business Profile' }
]

const BOOKING_FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'REQUESTED', label: 'Requested' },
  { id: 'ACCEPTED', label: 'Accepted' },
  { id: 'IN_PROGRESS', label: 'In Progress' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'CLOSED', label: 'Rejected / Cancelled' }
]

const WEEKDAYS = [
  { index: 0, label: 'Sunday', short: 'Sun' },
  { index: 1, label: 'Monday', short: 'Mon' },
  { index: 2, label: 'Tuesday', short: 'Tue' },
  { index: 3, label: 'Wednesday', short: 'Wed' },
  { index: 4, label: 'Thursday', short: 'Thu' },
  { index: 5, label: 'Friday', short: 'Fri' },
  { index: 6, label: 'Saturday', short: 'Sat' }
]

function ProviderDashboard() {
  const navigate = useNavigate()
  const location = useLocation()

  const [currentUser, setCurrentUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [provider, setProvider] = useState(null)
  const [activeSection, setActiveSection] = useState('overview')

  const [services, setServices] = useState([])
  const [bookings, setBookings] = useState([])
  const [bookingFilter, setBookingFilter] = useState('ALL')
  const [isLoadingData, setIsLoadingData] = useState(false)
  const [feedback, setFeedback] = useState({ type: '', message: '' })

  // Service form state
  const [showServiceForm, setShowServiceForm] = useState(false)
  const [editingService, setEditingService] = useState(null)
  const [isSavingService, setIsSavingService] = useState(false)
  const [serviceFormError, setServiceFormError] = useState('')

  // Schedule form state
  const [scheduleStart, setScheduleStart] = useState('09:00')
  const [scheduleEnd, setScheduleEnd] = useState('18:00')
  const [daysOff, setDaysOff] = useState([])
  const [isSavingSchedule, setIsSavingSchedule] = useState(false)
  const [scheduleError, setScheduleError] = useState('')

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    name: '',
    bio: '',
    city: '',
    serviceAreas: '',
    experienceYears: '1'
  })
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState('')

  const syncProviderForms = useCallback((prov) => {
    setScheduleStart(prov.workingHours?.start || '09:00')
    setScheduleEnd(prov.workingHours?.end || '18:00')
    setDaysOff(Array.isArray(prov.daysOff) ? prov.daysOff : [])
    setProfileForm({
      name: prov.name || '',
      bio: prov.bio || '',
      city: prov.city || '',
      serviceAreas: prov.serviceAreas || '',
      experienceYears: String(prov.experienceYears ?? 0)
    })
  }, [])

  const loadProviderData = useCallback(async (providerId) => {
    setIsLoadingData(true)
    try {
      const [provServices, provBookings] = await Promise.all([
        serviceService.getServicesByProvider(providerId),
        bookingService.getBookingsForProvider(providerId)
      ])
      setServices(provServices)
      setBookings(provBookings)
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to load provider dashboard data.'
      })
    } finally {
      setIsLoadingData(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function init() {
      const user = await authService.getCurrentUser()
      if (cancelled) return

      if (!user) {
        navigate('/login', {
          replace: true,
          state: { from: location.pathname }
        })
        return
      }

      setCurrentUser(user)
      setAuthChecked(true)

      if (user.accountType !== 'PROVIDER') {
        return
      }

      const profResult = await providerService.getProviderProfile(user)
      if (cancelled) return

      if (profResult.ok) {
        setProvider(profResult.provider)
        syncProviderForms(profResult.provider)
        await loadProviderData(profResult.provider.id)
      }
    }

    init()

    return () => {
      cancelled = true
    }
  }, [navigate, location.pathname, loadProviderData, syncProviderForms])

  const isApproved = provider?.approvalStatus === 'APPROVED'

  const stats = useMemo(() => {
    return {
      totalServices: services.length,
      activeServices: services.filter((s) => s.isActive).length,
      totalBookings: bookings.length,
      pendingRequests: bookings.filter((b) => b.status === 'REQUESTED').length,
      completedBookings: bookings.filter((b) => b.status === 'COMPLETED').length
    }
  }, [services, bookings])

  const filteredBookings = useMemo(() => {
    if (bookingFilter === 'ALL') return bookings
    if (bookingFilter === 'CLOSED') {
      return bookings.filter(
        (b) => b.status === 'REJECTED' || b.status === 'CANCELLED'
      )
    }
    return bookings.filter((b) => b.status === bookingFilter)
  }, [bookings, bookingFilter])

  const handleServiceSubmit = async (formPayload) => {
    if (!provider) return
    setServiceFormError('')
    setIsSavingService(true)

    try {
      const result = editingService
        ? await serviceService.updateService({
            providerId: provider.id,
            serviceId: editingService.id,
            ...formPayload
          })
        : await serviceService.createService({
            providerId: provider.id,
            ...formPayload
          })

      if (!result.ok) {
        setServiceFormError(result.error)
        return
      }

      setFeedback({
        type: 'success',
        message: editingService
          ? 'Service updated successfully.'
          : 'Service added successfully.'
      })
      setShowServiceForm(false)
      setEditingService(null)
      await loadProviderData(provider.id)
    } catch (err) {
      setServiceFormError(err?.message || 'Unable to save service.')
    } finally {
      setIsSavingService(false)
    }
  }

  const handleToggleServiceStatus = async (service) => {
    if (!provider) return
    setFeedback({ type: '', message: '' })

    const result = await serviceService.setServiceActiveStatus({
      providerId: provider.id,
      serviceId: service.id,
      isActive: !service.isActive
    })

    if (!result.ok) {
      setFeedback({ type: 'error', message: result.error })
      return
    }

    setFeedback({
      type: 'success',
      message: `${result.service.name} is now ${
        result.service.isActive ? 'active' : 'inactive'
      }.`
    })
    await loadProviderData(provider.id)
  }

  const handleUpdateBookingStatus = async ({ bookingId, nextStatus, reason }) => {
    if (!provider) {
      return { ok: false, error: 'Provider profile unavailable.' }
    }

    const result = await bookingService.updateBookingStatusByProvider({
      bookingId,
      providerId: provider.id,
      nextStatus,
      reason
    })

    if (result.ok) {
      setFeedback({
        type: 'success',
        message: `Booking ${result.booking.id} updated to ${result.booking.status}.`
      })
      await loadProviderData(provider.id)
    }

    return result
  }

  const toggleDayOff = (dayIndex) => {
    setScheduleError('')
    setDaysOff((prev) =>
      prev.includes(dayIndex)
        ? prev.filter((d) => d !== dayIndex)
        : [...prev, dayIndex].sort()
    )
  }

  const handleSaveSchedule = async (e) => {
    e.preventDefault()
    if (!provider) return

    setScheduleError('')
    setFeedback({ type: '', message: '' })
    setIsSavingSchedule(true)

    try {
      const result = await providerService.updateProviderSchedule({
        providerId: provider.id,
        workingHours: { start: scheduleStart, end: scheduleEnd },
        daysOff
      })

      if (!result.ok) {
        setScheduleError(result.error)
        return
      }

      setProvider(result.provider)
      syncProviderForms(result.provider)
      setFeedback({
        type: 'success',
        message: 'Schedule saved. Future booking availability is updated.'
      })
    } catch (err) {
      setScheduleError(err?.message || 'Unable to save schedule.')
    } finally {
      setIsSavingSchedule(false)
    }
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (!provider) return

    setProfileError('')
    setFeedback({ type: '', message: '' })
    setIsSavingProfile(true)

    try {
      const result = await providerService.updateProviderProfile({
        providerId: provider.id,
        name: profileForm.name,
        bio: profileForm.bio,
        city: profileForm.city,
        serviceAreas: profileForm.serviceAreas,
        experienceYears: Number(profileForm.experienceYears)
      })

      if (!result.ok) {
        setProfileError(result.error)
        return
      }

      setProvider(result.provider)
      syncProviderForms(result.provider)
      setFeedback({
        type: 'success',
        message: 'Business profile updated.'
      })
      await loadProviderData(result.provider.id)
    } catch (err) {
      setProfileError(err?.message || 'Unable to update business profile.')
    } finally {
      setIsSavingProfile(false)
    }
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-off-white flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-6 md:px-8 py-12">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-sage rounded w-64" />
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-24 bg-sage rounded-xl" />
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  if (currentUser.accountType !== 'PROVIDER') {
    return (
      <div className="min-h-screen bg-off-white flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full bg-white border border-border rounded-2xl p-8 text-center">
            <p className="text-primary text-xs font-semibold uppercase tracking-wider">
              Access Restricted
            </p>
            <h1 className="text-2xl font-bold text-charcoal mt-2">
              Provider dashboard only
            </h1>
            <p className="text-sm text-muted mt-3 leading-relaxed">
              Only registered service provider accounts can access this
              dashboard.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Button to="/" variant="primary" fullWidth>
                Back to Home
              </Button>
              <Button to="/services" variant="secondary" fullWidth>
                Browse Services
              </Button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  const statCards = [
    { label: 'Total services', value: stats.totalServices },
    { label: 'Active services', value: stats.activeServices },
    { label: 'Total bookings', value: stats.totalBookings },
    { label: 'Pending requests', value: stats.pendingRequests },
    { label: 'Completed bookings', value: stats.completedBookings }
  ]

  return (
    <div className="min-h-screen bg-off-white flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-border rounded-2xl p-4 lg:sticky lg:top-24">
            <div className="hidden lg:block px-3 pb-4 mb-3 border-b border-border">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Provider Portal
              </p>
              <p className="text-base font-semibold text-charcoal mt-1 truncate">
                {provider?.name || currentUser.name}
              </p>
              <span
                className={`mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
                  isApproved
                    ? 'bg-sage text-primary border-primary/25'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {provider?.approvalStatus || 'PENDING'}
              </span>
            </div>

            <nav
              aria-label="Provider dashboard sections"
              className="flex lg:flex-col gap-2 overflow-x-auto"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id)
                      setFeedback({ type: '', message: '' })
                    }}
                    className={`px-4 py-2.5 rounded-lg text-sm font-medium text-left whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-sage text-primary border border-primary/20'
                        : 'text-charcoal hover:bg-off-white border border-transparent'
                    }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </nav>
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-9 min-w-0 space-y-6">
            {/* Pending Approval Notice */}
            {provider && !isApproved && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
                <p className="text-sm font-semibold text-amber-900">
                  Account pending admin approval
                </p>
                <p className="text-sm text-amber-800 mt-1 leading-relaxed">
                  You can complete your business profile, configure your
                  schedule, and draft services now. Publishing or activating
                  services is disabled until an admin approves your provider
                  account.
                </p>
              </div>
            )}

            {feedback.message && (
              <div
                role={feedback.type === 'error' ? 'alert' : 'status'}
                className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
                  feedback.type === 'error'
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-primary/20 bg-sage text-charcoal'
                }`}
              >
                <span>{feedback.message}</span>
                <button
                  type="button"
                  onClick={() => setFeedback({ type: '', message: '' })}
                  className="text-xs font-medium underline shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* OVERVIEW */}
            {activeSection === 'overview' && (
              <>
                <div className="bg-sage border border-border rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                      Overview
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-bold text-charcoal mt-1">
                      Welcome, {currentUser.name.split(' ')[0]}
                    </h1>
                    <p className="text-sm text-muted mt-1.5">
                      {provider?.name} · Approval status:{' '}
                      <span className="font-semibold text-charcoal">
                        {provider?.approvalStatus}
                      </span>
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setActiveSection('services')
                      setEditingService(null)
                      setServiceFormError('')
                      setShowServiceForm(true)
                    }}
                  >
                    + Add Service
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  {statCards.map((card) => (
                    <div
                      key={card.label}
                      className="bg-white border border-border rounded-xl p-4"
                    >
                      <p className="text-xs font-medium text-muted">
                        {card.label}
                      </p>
                      <p className="text-2xl font-bold text-charcoal mt-2">
                        {isLoadingData ? '—' : card.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white border border-border rounded-2xl p-6">
                    <h2 className="text-lg font-semibold text-charcoal">
                      Manage Services
                    </h2>
                    <p className="text-sm text-muted mt-1.5">
                      Keep your service offerings, pricing, and durations up to
                      date for customers.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-4"
                      onClick={() => setActiveSection('services')}
                    >
                      Go to My Services →
                    </Button>
                  </div>

                  <div className="bg-white border border-border rounded-2xl p-6">
                    <h2 className="text-lg font-semibold text-charcoal">
                      Booking Requests
                    </h2>
                    <p className="text-sm text-muted mt-1.5">
                      Review incoming requests and update active job statuses.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-4"
                      onClick={() => setActiveSection('bookings')}
                    >
                      View Requests →
                    </Button>
                  </div>
                </div>
              </>
            )}

            {/* MY SERVICES */}
            {activeSection === 'services' && (
              <section className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
                      My Services
                    </h1>
                    <p className="text-sm text-muted mt-1">
                      Add, edit, or activate/deactivate the services you offer.
                    </p>
                  </div>
                  {!showServiceForm && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setEditingService(null)
                        setServiceFormError('')
                        setShowServiceForm(true)
                      }}
                    >
                      + Add Service
                    </Button>
                  )}
                </div>

                {showServiceForm && (
                  <ProviderServiceForm
                    key={editingService?.id || 'new-service'}
                    initialService={editingService}
                    isApproved={isApproved}
                    isSubmitting={isSavingService}
                    serverError={serviceFormError}
                    onSubmit={handleServiceSubmit}
                    onCancel={() => {
                      setShowServiceForm(false)
                      setEditingService(null)
                      setServiceFormError('')
                    }}
                  />
                )}

                {isLoadingData ? (
                  <div className="space-y-3 animate-pulse">
                    {[1, 2].map((i) => (
                      <div key={i} className="h-28 bg-sage rounded-2xl" />
                    ))}
                  </div>
                ) : services.length === 0 ? (
                  <div className="bg-white border border-border rounded-2xl p-10 text-center">
                    <h2 className="text-lg font-semibold text-charcoal">
                      No services added yet
                    </h2>
                    <p className="text-sm text-muted mt-2 max-w-md mx-auto">
                      Create your first service listing to start showing what
                      you offer on ServeEase.
                    </p>
                    {!showServiceForm && (
                      <Button
                        variant="primary"
                        size="sm"
                        className="mt-5"
                        onClick={() => {
                          setEditingService(null)
                          setServiceFormError('')
                          setShowServiceForm(true)
                        }}
                      >
                        Add your first service
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {services.map((service) => (
                      <article
                        key={service.id}
                        className="bg-white border border-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold text-charcoal">
                              {service.name}
                            </h3>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${
                                service.isActive
                                  ? 'bg-sage text-primary border-primary/20'
                                  : 'bg-off-white text-muted border-border'
                              }`}
                            >
                              {service.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          <p className="text-xs text-muted">
                            {service.category} · {service.duration} · ₹
                            {Number(service.price).toLocaleString('en-IN')}
                          </p>
                          <p className="text-sm text-muted line-clamp-2">
                            {service.description}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditingService(service)
                              setServiceFormError('')
                              setShowServiceForm(true)
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleToggleServiceStatus(service)}
                          >
                            {service.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* BOOKING REQUESTS */}
            {activeSection === 'bookings' && (
              <section className="space-y-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
                    Booking Requests
                  </h1>
                  <p className="text-sm text-muted mt-1">
                    Accept, reject, start, cancel, or complete bookings assigned
                    to your business.
                  </p>
                </div>

                <div
                  className="flex flex-wrap items-center gap-2"
                  role="tablist"
                  aria-label="Filter booking requests"
                >
                  {BOOKING_FILTERS.map((filter) => {
                    const isActive = bookingFilter === filter.id
                    return (
                      <button
                        key={filter.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setBookingFilter(filter.id)}
                        className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                          isActive
                            ? 'bg-primary text-white border-primary'
                            : 'bg-white text-charcoal border-border hover:border-primary hover:text-primary'
                        }`}
                      >
                        {filter.label}
                      </button>
                    )
                  })}
                </div>

                {isLoadingData ? (
                  <div className="space-y-3 animate-pulse">
                    {[1, 2].map((i) => (
                      <div key={i} className="h-36 bg-sage rounded-2xl" />
                    ))}
                  </div>
                ) : bookings.length === 0 ? (
                  <div className="bg-white border border-border rounded-2xl p-10 text-center">
                    <h2 className="text-lg font-semibold text-charcoal">
                      No booking requests yet
                    </h2>
                    <p className="text-sm text-muted mt-2">
                      Once customers book your active services, their requests
                      will appear here.
                    </p>
                  </div>
                ) : filteredBookings.length === 0 ? (
                  <div className="bg-white border border-border rounded-2xl p-10 text-center">
                    <h2 className="text-lg font-semibold text-charcoal">
                      No bookings match this status
                    </h2>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-4"
                      onClick={() => setBookingFilter('ALL')}
                    >
                      Show all bookings
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredBookings.map((booking) => (
                      <ProviderBookingCard
                        key={booking.id}
                        booking={booking}
                        onUpdateStatus={handleUpdateBookingStatus}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* SCHEDULE */}
            {activeSection === 'schedule' && (
              <section className="space-y-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
                    Schedule
                  </h1>
                  <p className="text-sm text-muted mt-1">
                    Select your working days and uniform working hours applied
                    to all open days.
                  </p>
                </div>

                <form
                  onSubmit={handleSaveSchedule}
                  className="bg-white border border-border rounded-2xl p-6 sm:p-8 space-y-6"
                >
                  {scheduleError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                      {scheduleError}
                    </div>
                  )}

                  <div>
                    <p className="text-sm font-medium text-charcoal mb-3">
                      Working days (click to mark a day off)
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
                      {WEEKDAYS.map((day) => {
                        const isOff = daysOff.includes(day.index)
                        return (
                          <button
                            key={day.index}
                            type="button"
                            onClick={() => toggleDayOff(day.index)}
                            aria-pressed={!isOff}
                            className={`px-3 py-3 rounded-xl border text-center transition-colors ${
                              isOff
                                ? 'bg-off-white border-border text-muted'
                                : 'bg-sage border-primary/30 text-primary font-semibold'
                            }`}
                          >
                            <span className="block text-sm">{day.short}</span>
                            <span className="block text-[11px] mt-0.5 font-normal">
                              {isOff ? 'Day off' : 'Open'}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md">
                    <div>
                      <label
                        htmlFor="work-start"
                        className="block text-sm font-medium text-charcoal mb-1.5"
                      >
                        Start time
                      </label>
                      <input
                        id="work-start"
                        type="time"
                        value={scheduleStart}
                        onChange={(e) => {
                          setScheduleStart(e.target.value)
                          setScheduleError('')
                        }}
                        className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="work-end"
                        className="block text-sm font-medium text-charcoal mb-1.5"
                      >
                        End time
                      </label>
                      <input
                        id="work-end"
                        type="time"
                        value={scheduleEnd}
                        onChange={(e) => {
                          setScheduleEnd(e.target.value)
                          setScheduleError('')
                        }}
                        className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={isSavingSchedule}
                    className="disabled:opacity-60"
                  >
                    {isSavingSchedule ? 'Saving...' : 'Save Schedule'}
                  </Button>
                </form>
              </section>
            )}

            {/* BUSINESS PROFILE */}
            {activeSection === 'profile' && (
              <section className="space-y-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
                    Business Profile
                  </h1>
                  <p className="text-sm text-muted mt-1">
                    Keep your business details accurate for customers.
                  </p>
                </div>

                <form
                  onSubmit={handleSaveProfile}
                  className="bg-white border border-border rounded-2xl p-6 sm:p-8 space-y-5"
                >
                  {profileError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                      {profileError}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Approval Status (read-only)
                      </p>
                      <span
                        className={`mt-1.5 inline-flex items-center px-3 py-1 rounded-full border text-xs font-semibold ${
                          isApproved
                            ? 'bg-sage text-primary border-primary/25'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {provider?.approvalStatus || 'PENDING'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="prov-name"
                        className="block text-sm font-medium text-charcoal mb-1.5"
                      >
                        Business name
                      </label>
                      <input
                        id="prov-name"
                        type="text"
                        value={profileForm.name}
                        onChange={(e) =>
                          setProfileForm((prev) => ({
                            ...prev,
                            name: e.target.value
                          }))
                        }
                        className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="prov-city"
                        className="block text-sm font-medium text-charcoal mb-1.5"
                      >
                        City
                      </label>
                      <input
                        id="prov-city"
                        type="text"
                        value={profileForm.city}
                        onChange={(e) =>
                          setProfileForm((prev) => ({
                            ...prev,
                            city: e.target.value
                          }))
                        }
                        placeholder="e.g. Bengaluru"
                        className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="prov-bio"
                      className="block text-sm font-medium text-charcoal mb-1.5"
                    >
                      Description
                    </label>
                    <textarea
                      id="prov-bio"
                      rows={3}
                      value={profileForm.bio}
                      onChange={(e) =>
                        setProfileForm((prev) => ({
                          ...prev,
                          bio: e.target.value
                        }))
                      }
                      placeholder="Tell customers about your team and expertise..."
                      className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="prov-areas"
                        className="block text-sm font-medium text-charcoal mb-1.5"
                      >
                        Service areas
                      </label>
                      <input
                        id="prov-areas"
                        type="text"
                        value={profileForm.serviceAreas}
                        onChange={(e) =>
                          setProfileForm((prev) => ({
                            ...prev,
                            serviceAreas: e.target.value
                          }))
                        }
                        placeholder="e.g. Indiranagar, Koramangala"
                        className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="prov-exp"
                        className="block text-sm font-medium text-charcoal mb-1.5"
                      >
                        Experience (years)
                      </label>
                      <input
                        id="prov-exp"
                        type="number"
                        min="0"
                        max="80"
                        step="1"
                        value={profileForm.experienceYears}
                        onChange={(e) =>
                          setProfileForm((prev) => ({
                            ...prev,
                            experienceYears: e.target.value
                          }))
                        }
                        className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={isSavingProfile}
                    className="disabled:opacity-60"
                  >
                    {isSavingProfile ? 'Saving...' : 'Save Profile'}
                  </Button>
                </form>
              </section>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default ProviderDashboard
