import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Button from '../components/Button'
import DashboardBookingCard from '../components/DashboardBookingCard'
import ComplaintStatusBadge from '../components/ComplaintStatusBadge'
import ComplaintHistoryTimeline from '../components/ComplaintHistoryTimeline'
import { authService } from '../services/authService'
import { bookingService } from '../services/bookingService'
import { complaintService } from '../services/complaintService'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'bookings', label: 'My Bookings' },
  { id: 'complaints', label: 'My Complaints' },
  { id: 'profile', label: 'Profile' }
]

const BOOKING_FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'UPCOMING', label: 'Upcoming' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'CANCELLED_REJECTED', label: 'Cancelled / Rejected' }
]

const UPCOMING_STATUSES = new Set(['REQUESTED', 'ACCEPTED', 'IN_PROGRESS'])
const CANCELLED_OR_REJECTED_STATUSES = new Set(['CANCELLED', 'REJECTED'])

function CustomerDashboard() {
  const navigate = useNavigate()
  const location = useLocation()

  const [currentUser, setCurrentUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [activeSection, setActiveSection] = useState('overview')
  const [activeFilter, setActiveFilter] = useState('ALL')

  const [bookings, setBookings] = useState([])
  const [isLoadingBookings, setIsLoadingBookings] = useState(false)
  const [bookingsError, setBookingsError] = useState('')

  const [complaints, setComplaints] = useState([])
  const [isLoadingComplaints, setIsLoadingComplaints] = useState(false)
  const [complaintsError, setComplaintsError] = useState('')
  const [selectedComplaint, setSelectedComplaint] = useState(null)

  const loadBookings = useCallback(async (customerId) => {
    setIsLoadingBookings(true)
    setBookingsError('')

    try {
      const data = await bookingService.getBookingsForCustomer(customerId)
      setBookings(data)
    } catch (err) {
      setBookingsError(
        err?.message || 'Unable to load your bookings right now.'
      )
      setBookings([])
    } finally {
      setIsLoadingBookings(false)
    }
  }, [])

  const loadComplaints = useCallback(async (user) => {
    setIsLoadingComplaints(true)
    setComplaintsError('')

    try {
      const res = await complaintService.getComplaintsForCustomer(user)
      if (!res.ok) {
        setComplaintsError(res.error)
        setComplaints([])
      } else {
        setComplaints(res.complaints)
      }
    } catch (err) {
      setComplaintsError(
        err?.message || 'Unable to load your complaints right now.'
      )
      setComplaints([])
    } finally {
      setIsLoadingComplaints(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function checkAuthAndLoad() {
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
      setAuthChecked(true)

      if (user.accountType === 'CUSTOMER') {
        await Promise.all([loadBookings(user.id), loadComplaints(user)])
      }
    }

    checkAuthAndLoad()

    return () => {
      cancelled = true
    }
  }, [navigate, location.pathname, loadBookings, loadComplaints])

  const stats = useMemo(() => {
    const total = bookings.length
    const upcoming = bookings.filter((b) => UPCOMING_STATUSES.has(b.status)).length
    const completed = bookings.filter((b) => b.status === 'COMPLETED').length
    const cancelledOrRejected = bookings.filter((b) =>
      CANCELLED_OR_REJECTED_STATUSES.has(b.status)
    ).length

    return { total, upcoming, completed, cancelledOrRejected }
  }, [bookings])

  const filteredBookings = useMemo(() => {
    if (activeFilter === 'UPCOMING') {
      return bookings.filter((b) => UPCOMING_STATUSES.has(b.status))
    }
    if (activeFilter === 'COMPLETED') {
      return bookings.filter((b) => b.status === 'COMPLETED')
    }
    if (activeFilter === 'CANCELLED_REJECTED') {
      return bookings.filter((b) =>
        CANCELLED_OR_REJECTED_STATUSES.has(b.status)
      )
    }
    return bookings
  }, [bookings, activeFilter])

  const recentBookings = useMemo(() => bookings.slice(0, 3), [bookings])

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-off-white flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-6 md:px-8 py-12">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-sage rounded w-64" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="h-24 bg-sage rounded-xl" />
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  if (currentUser.accountType !== 'CUSTOMER') {
    return (
      <div className="min-h-screen bg-off-white flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full bg-white border border-border rounded-2xl p-8 text-center">
            <p className="text-primary text-xs font-semibold uppercase tracking-wider">
              Access Restricted
            </p>
            <h1 className="text-2xl font-bold text-charcoal mt-2">
              Customer dashboard only
            </h1>
            <p className="text-sm text-muted mt-3 leading-relaxed">
              You are currently signed in as a{' '}
              <span className="font-medium text-charcoal">
                {currentUser.accountType === 'PROVIDER'
                  ? 'Service Provider'
                  : currentUser.accountType}
              </span>
              . Please sign in with a customer account to view customer
              bookings.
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
    { label: 'Total bookings', value: stats.total, accent: 'text-charcoal' },
    { label: 'Upcoming', value: stats.upcoming, accent: 'text-primary' },
    { label: 'Completed', value: stats.completed, accent: 'text-emerald-700' },
    {
      label: 'Cancelled / Rejected',
      value: stats.cancelledOrRejected,
      accent: 'text-muted'
    }
  ]

  return (
    <div className="min-h-screen bg-off-white flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3 bg-white border border-border rounded-2xl p-4 lg:sticky lg:top-24">
            <div className="hidden lg:block px-3 pb-4 mb-3 border-b border-border">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Customer Portal
              </p>
              <p className="text-base font-semibold text-charcoal mt-1 truncate">
                {currentUser.name}
              </p>
              <p className="text-xs text-muted truncate">{currentUser.email}</p>
            </div>

            <nav
              aria-label="Dashboard sections"
              className="flex lg:flex-col gap-2 overflow-x-auto"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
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

              <Link
                to="/services"
                className="px-4 py-2.5 rounded-lg text-sm font-medium text-charcoal hover:bg-off-white border border-transparent whitespace-nowrap transition-colors lg:mt-2 lg:pt-3 lg:border-t lg:border-border lg:rounded-t-none"
              >
                Browse Services →
              </Link>
            </nav>
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-9 min-w-0 space-y-6">
            {activeSection === 'overview' && (
              <>
                <div className="bg-sage border border-border rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                      Overview
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-bold text-charcoal mt-1">
                      Welcome back, {currentUser.name.split(' ')[0]}
                    </h1>
                    <p className="text-sm text-muted mt-2">
                      Track your upcoming appointments, view past bookings, or
                      schedule a new local service.
                    </p>
                  </div>
                  <Button to="/services" variant="primary" size="sm">
                    Book a Service
                  </Button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {statCards.map((card) => (
                    <div
                      key={card.label}
                      className="bg-white border border-border rounded-xl p-5"
                    >
                      <p className="text-xs font-medium text-muted">
                        {card.label}
                      </p>
                      <p className={`text-3xl font-bold mt-2 ${card.accent}`}>
                        {isLoadingBookings ? '—' : card.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Recent Bookings */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold text-charcoal">
                      Recent bookings
                    </h2>
                    {bookings.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveSection('bookings')}
                        className="text-sm font-semibold text-primary hover:underline"
                      >
                        View all →
                      </button>
                    )}
                  </div>

                  {isLoadingBookings ? (
                    <div className="space-y-3 animate-pulse">
                      {[1, 2].map((item) => (
                        <div key={item} className="h-28 bg-sage rounded-xl" />
                      ))}
                    </div>
                  ) : bookingsError ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 p-6 text-center"
                    >
                      <p className="text-sm text-red-700">{bookingsError}</p>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="mt-4"
                        onClick={() => loadBookings(currentUser.id)}
                      >
                        Try again
                      </Button>
                    </div>
                  ) : recentBookings.length === 0 ? (
                    <div className="bg-white border border-border rounded-2xl p-10 text-center">
                      <h3 className="text-lg font-semibold text-charcoal">
                        No bookings yet
                      </h3>
                      <p className="text-sm text-muted mt-2 max-w-md mx-auto">
                        You haven&apos;t booked any services yet. Explore our
                        local professionals and schedule your first appointment.
                      </p>
                      <Button
                        to="/services"
                        variant="primary"
                        size="sm"
                        className="mt-6"
                      >
                        Browse Services
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {recentBookings.map((booking) => (
                        <DashboardBookingCard
                          key={booking.id}
                          booking={booking}
                        />
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}

            {activeSection === 'bookings' && (
              <section className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
                      My Bookings
                    </h1>
                    <p className="text-sm text-muted mt-1">
                      Review your appointments, check statuses, or manage
                      eligible cancellations.
                    </p>
                  </div>
                  <Button to="/services" variant="primary" size="sm">
                    Book another service
                  </Button>
                </div>

                {/* Filter Tabs */}
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="tablist"
                  aria-label="Filter bookings by status"
                >
                  {BOOKING_FILTERS.map((filter) => {
                    const isActive = activeFilter === filter.id
                    return (
                      <button
                        key={filter.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveFilter(filter.id)}
                        className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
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

                {isLoadingBookings ? (
                  <div className="space-y-4 animate-pulse">
                    {[1, 2, 3].map((item) => (
                      <div key={item} className="h-28 bg-sage rounded-xl" />
                    ))}
                  </div>
                ) : bookingsError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-6 text-center"
                  >
                    <p className="text-sm text-red-700">{bookingsError}</p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-4"
                      onClick={() => loadBookings(currentUser.id)}
                    >
                      Try again
                    </Button>
                  </div>
                ) : bookings.length === 0 ? (
                  <div className="bg-white border border-border rounded-2xl p-12 text-center">
                    <h2 className="text-lg font-semibold text-charcoal">
                      You have no bookings yet
                    </h2>
                    <p className="text-sm text-muted mt-2 max-w-md mx-auto">
                      Once you book a service, it will appear here with live
                      status and appointment details.
                    </p>
                    <Button
                      to="/services"
                      variant="primary"
                      size="sm"
                      className="mt-6"
                    >
                      Browse Services
                    </Button>
                  </div>
                ) : filteredBookings.length === 0 ? (
                  <div className="bg-white border border-border rounded-2xl p-12 text-center">
                    <h2 className="text-lg font-semibold text-charcoal">
                      No bookings match this filter
                    </h2>
                    <p className="text-sm text-muted mt-2">
                      Try switching to another tab to see your other bookings.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-5"
                      onClick={() => setActiveFilter('ALL')}
                    >
                      Show all bookings
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredBookings.map((booking) => (
                      <DashboardBookingCard key={booking.id} booking={booking} />
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeSection === 'complaints' && (
              <section className="space-y-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
                    My Complaints
                  </h1>
                  <p className="text-sm text-muted mt-1">
                    Track the status and administrator responses for complaints
                    submitted on completed, cancelled, or rejected bookings.
                  </p>
                </div>

                {selectedComplaint && (
                  <div className="bg-white border border-primary/25 rounded-2xl p-6 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border">
                      <div>
                        <p className="text-xs font-mono text-muted">
                          {selectedComplaint.id} · Booking{' '}
                          {selectedComplaint.bookingId}
                        </p>
                        <h2 className="text-xl font-semibold text-charcoal mt-1">
                          {selectedComplaint.subject}
                        </h2>
                        <p className="text-xs text-muted mt-1">
                          {selectedComplaint.serviceName} ·{' '}
                          {selectedComplaint.providerName} ·{' '}
                          {complaintService.getCategoryLabel(
                            selectedComplaint.category
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <ComplaintStatusBadge
                          status={selectedComplaint.status}
                        />
                        <button
                          type="button"
                          onClick={() => setSelectedComplaint(null)}
                          className="text-xs font-medium text-muted hover:text-charcoal"
                        >
                          Close
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-charcoal leading-relaxed">
                      {selectedComplaint.description}
                    </p>

                    {selectedComplaint.adminResponse && (
                      <div className="rounded-xl bg-sage border border-primary/20 p-4 text-sm">
                        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                          Admin Response
                        </p>
                        <p className="text-charcoal mt-1.5 leading-relaxed">
                          {selectedComplaint.adminResponse}
                        </p>
                      </div>
                    )}

                    <div className="pt-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
                        History
                      </h3>
                      <ComplaintHistoryTimeline
                        history={selectedComplaint.history}
                      />
                    </div>
                  </div>
                )}

                {isLoadingComplaints ? (
                  <div className="space-y-3 animate-pulse">
                    {[1, 2].map((i) => (
                      <div key={i} className="h-28 bg-sage rounded-xl" />
                    ))}
                  </div>
                ) : complaintsError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-6 text-center"
                  >
                    <p className="text-sm text-red-700">{complaintsError}</p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-4"
                      onClick={() => loadComplaints(currentUser)}
                    >
                      Try again
                    </Button>
                  </div>
                ) : complaints.length === 0 ? (
                  <div className="bg-white border border-border rounded-2xl p-12 text-center">
                    <h2 className="text-lg font-semibold text-charcoal">
                      No complaints submitted
                    </h2>
                    <p className="text-sm text-muted mt-2 max-w-md mx-auto">
                      If you experience an issue with a completed, cancelled, or
                      rejected booking, you can raise a complaint from that
                      booking&apos;s detail page.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-5"
                      onClick={() => setActiveSection('bookings')}
                    >
                      Go to My Bookings
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {complaints.map((item) => (
                      <article
                        key={item.id}
                        className="bg-white border border-border rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs text-muted">
                              {item.id}
                            </span>
                            <ComplaintStatusBadge status={item.status} />
                          </div>
                          <h3 className="text-base font-semibold text-charcoal">
                            {item.subject}
                          </h3>
                          <p className="text-xs text-muted">
                            {item.serviceName} · Booking {item.bookingId} ·{' '}
                            {complaintService.getCategoryLabel(item.category)}
                          </p>
                          <p className="text-xs text-muted">
                            Submitted{' '}
                            {new Date(item.createdAt).toLocaleString('en-IN', {
                              dateStyle: 'medium',
                              timeStyle: 'short'
                            })}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelectedComplaint(item)}
                          >
                            View details
                          </Button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeSection === 'profile' && (
              <section className="space-y-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
                    Profile
                  </h1>
                  <p className="text-sm text-muted mt-1">
                    Your account information on ServeEase.
                  </p>
                </div>

                <div className="bg-white border border-border rounded-2xl p-6 sm:p-8">
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Full Name
                      </dt>
                      <dd className="text-base font-medium text-charcoal mt-1.5">
                        {currentUser.name}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Email Address
                      </dt>
                      <dd className="text-base font-medium text-charcoal mt-1.5">
                        {currentUser.email}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Phone Number
                      </dt>
                      <dd className="text-base font-medium text-charcoal mt-1.5">
                        {currentUser.phone || 'Not provided'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Account Role
                      </dt>
                      <dd className="mt-1.5">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-sage border border-primary/20 text-xs font-semibold text-primary">
                          Customer
                        </span>
                      </dd>
                    </div>
                  </dl>

                  <p className="text-xs text-muted mt-8 pt-5 border-t border-border">
                    Profile editing will be available in a future update.
                  </p>
                </div>
              </section>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default CustomerDashboard
