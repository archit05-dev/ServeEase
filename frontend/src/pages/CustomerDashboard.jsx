import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Button from '../components/Button'
import DashboardBookingCard from '../components/DashboardBookingCard'
import { authService } from '../services/authService'
import { bookingService } from '../services/bookingService'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'bookings', label: 'My Bookings' },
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
        await loadBookings(user.id)
      }
    }

    checkAuthAndLoad()

    return () => {
      cancelled = true
    }
  }, [navigate, location.pathname, loadBookings])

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

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 md:px-8 py-10">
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
          <div className="lg:col-span-9 space-y-6">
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
