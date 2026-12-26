import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Button from '../components/Button'
import BookingStatusBadge from '../components/BookingStatusBadge'
import ComplaintStatusBadge from '../components/ComplaintStatusBadge'
import ComplaintHistoryTimeline from '../components/ComplaintHistoryTimeline'
import { authService } from '../services/authService'
import { adminService } from '../services/adminService'
import { bookingService } from '../services/bookingService'
import { complaintService } from '../services/complaintService'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'providers', label: 'Providers' },
  { id: 'users', label: 'Users' },
  { id: 'services', label: 'Services' },
  { id: 'bookings', label: 'Bookings' },
  { id: 'complaints', label: 'Complaints' }
]

const COMPLAINT_FILTERS = ['ALL', 'OPEN', 'UNDER_REVIEW', 'RESOLVED', 'REJECTED']
const COMPLAINT_TRANSITION_LABELS = {
  UNDER_REVIEW: 'Move to Under Review',
  RESOLVED: 'Resolve Complaint',
  REJECTED: 'Reject Complaint'
}

const PROVIDER_FILTERS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED']
const USER_FILTERS = ['ALL', 'CUSTOMER', 'PROVIDER', 'ADMIN']
const SERVICE_FILTERS = ['ALL', 'ACTIVE', 'INACTIVE']
const BOOKING_FILTERS = [
  'ALL',
  'REQUESTED',
  'ACCEPTED',
  'IN_PROGRESS',
  'COMPLETED',
  'REJECTED',
  'CANCELLED'
]

const APPROVAL_STYLES = {
  APPROVED: 'bg-sage text-primary border-primary/25',
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200'
}

const BOOKING_STATUS_ORDER = [
  'REQUESTED',
  'ACCEPTED',
  'IN_PROGRESS',
  'COMPLETED',
  'REJECTED',
  'CANCELLED'
]

function formatTimestamp(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  })
}

function AdminDashboard() {
  const navigate = useNavigate()
  const location = useLocation()

  const [currentUser, setCurrentUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [activeSection, setActiveSection] = useState('overview')

  const [overview, setOverview] = useState(null)
  const [providers, setProviders] = useState([])
  const [users, setUsers] = useState([])
  const [services, setServices] = useState([])
  const [bookings, setBookings] = useState([])
  const [activity, setActivity] = useState([])
  const [complaints, setComplaints] = useState([])
  const [complaintSummary, setComplaintSummary] = useState(null)

  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [feedback, setFeedback] = useState({ type: '', message: '' })

  // Filters & search
  const [providerFilter, setProviderFilter] = useState('ALL')
  const [userFilter, setUserFilter] = useState('ALL')
  const [userSearch, setUserSearch] = useState('')
  const [serviceFilter, setServiceFilter] = useState('ALL')
  const [serviceSearch, setServiceSearch] = useState('')
  const [bookingFilter, setBookingFilter] = useState('ALL')
  const [bookingSearch, setBookingSearch] = useState('')
  const [complaintFilter, setComplaintFilter] = useState('ALL')
  const [complaintCategoryFilter, setComplaintCategoryFilter] = useState('ALL')
  const [complaintSearch, setComplaintSearch] = useState('')
  const [complaintSortOrder, setComplaintSortOrder] = useState('NEWEST')

  // Provider rejection inline state
  const [rejectingProviderId, setRejectingProviderId] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')
  const [actionProviderId, setActionProviderId] = useState('')

  // Selected booking / complaint detail panels
  const [selectedBooking, setSelectedBooking] = useState(null)
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [complaintActionStatus, setComplaintActionStatus] = useState('')
  const [adminResponseInput, setAdminResponseInput] = useState('')
  const [isUpdatingComplaint, setIsUpdatingComplaint] = useState(false)

  const loadAdminData = useCallback(async (actor) => {
    setIsLoading(true)
    setLoadError('')

    try {
      const [
        overviewRes,
        providersRes,
        usersRes,
        servicesRes,
        bookingsRes,
        activityRes,
        complaintsRes,
        complaintSummaryRes
      ] = await Promise.all([
        adminService.getOverview(actor),
        adminService.getProviders(actor),
        adminService.getUsers(actor),
        adminService.getServices(actor),
        adminService.getBookings(actor),
        adminService.getRecentActivity(actor, { limit: 10 }),
        complaintService.getAllComplaintsForAdmin(actor),
        complaintService.getComplaintSummaryForAdmin(actor)
      ])

      const firstError = [
        overviewRes,
        providersRes,
        usersRes,
        servicesRes,
        bookingsRes,
        activityRes,
        complaintsRes,
        complaintSummaryRes
      ].find((res) => !res.ok)

      if (firstError) {
        setLoadError(firstError.error || 'Unable to load admin data.')
        return
      }

      setOverview(overviewRes.stats)
      setProviders(providersRes.providers)
      setUsers(usersRes.users)
      setServices(servicesRes.services)
      setBookings(bookingsRes.bookings)
      setActivity(activityRes.events)
      setComplaints(complaintsRes.complaints)
      setComplaintSummary(complaintSummaryRes.summary)
    } catch (err) {
      setLoadError(
        err?.message || 'Unable to load platform administration data.'
      )
    } finally {
      setIsLoading(false)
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

      if (user.accountType === 'ADMIN') {
        await loadAdminData(user)
      }
    }

    init()

    return () => {
      cancelled = true
    }
  }, [navigate, location.pathname, loadAdminData])

  const handleApproveProvider = async (provider) => {
    if (!currentUser || actionProviderId) return
    setFeedback({ type: '', message: '' })
    setActionProviderId(provider.id)

    try {
      const result = await adminService.approveProvider({
        actor: currentUser,
        providerId: provider.id
      })

      if (!result.ok) {
        setFeedback({ type: 'error', message: result.error })
        return
      }

      setFeedback({
        type: 'success',
        message: `${result.provider.name} has been approved.`
      })
      setRejectingProviderId('')
      setRejectionReason('')
      await loadAdminData(currentUser)
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to approve provider.'
      })
    } finally {
      setActionProviderId('')
    }
  }

  const handleConfirmRejectProvider = async (e, provider) => {
    e.preventDefault()
    if (!currentUser || actionProviderId) return

    if (!rejectionReason.trim()) {
      setFeedback({
        type: 'error',
        message: 'Please provide a reason for rejecting this provider.'
      })
      return
    }

    setFeedback({ type: '', message: '' })
    setActionProviderId(provider.id)

    try {
      const result = await adminService.rejectProvider({
        actor: currentUser,
        providerId: provider.id,
        reason: rejectionReason
      })

      if (!result.ok) {
        setFeedback({ type: 'error', message: result.error })
        return
      }

      setFeedback({
        type: 'success',
        message: `${result.provider.name} has been rejected.`
      })
      setRejectingProviderId('')
      setRejectionReason('')
      await loadAdminData(currentUser)
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to reject provider.'
      })
    } finally {
      setActionProviderId('')
    }
  }

  const filteredProviders = useMemo(() => {
    if (providerFilter === 'ALL') return providers
    return providers.filter((p) => p.approvalStatus === providerFilter)
  }, [providers, providerFilter])

  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase()
    return users.filter((user) => {
      if (userFilter !== 'ALL' && user.accountType !== userFilter) {
        return false
      }
      if (!query) return true
      return (
        (user.name || '').toLowerCase().includes(query) ||
        (user.email || '').toLowerCase().includes(query) ||
        (user.phone || '').toLowerCase().includes(query) ||
        (user.providerBusinessName || '').toLowerCase().includes(query)
      )
    })
  }, [users, userFilter, userSearch])

  const filteredServices = useMemo(() => {
    const query = serviceSearch.trim().toLowerCase()
    return services.filter((service) => {
      if (serviceFilter === 'ACTIVE' && service.isActive === false) return false
      if (serviceFilter === 'INACTIVE' && service.isActive !== false) return false
      if (!query) return true
      return (
        (service.name || '').toLowerCase().includes(query) ||
        (service.providerName || '').toLowerCase().includes(query) ||
        (service.category || '').toLowerCase().includes(query) ||
        (service.location || '').toLowerCase().includes(query)
      )
    })
  }, [services, serviceFilter, serviceSearch])

  const handleUpdateComplaintStatus = async ({
    complaintId,
    nextStatus,
    responseText = ''
  }) => {
    if (!currentUser || isUpdatingComplaint) return

    setFeedback({ type: '', message: '' })
    setIsUpdatingComplaint(true)

    try {
      const result = await complaintService.updateComplaintStatusByAdmin({
        actor: currentUser,
        complaintId,
        nextStatus,
        adminResponse: responseText
      })

      if (!result.ok) {
        setFeedback({ type: 'error', message: result.error })
        return
      }

      setSelectedComplaint(result.complaint)
      setComplaintActionStatus('')
      setAdminResponseInput('')
      setFeedback({
        type: 'success',
        message: `Complaint ${result.complaint.id} updated to ${result.complaint.status}.`
      })
      await loadAdminData(currentUser)
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to update complaint status.'
      })
    } finally {
      setIsUpdatingComplaint(false)
    }
  }

  const filteredComplaints = useMemo(() => {
    const query = complaintSearch.trim().toLowerCase()
    const matches = complaints.filter((item) => {
      if (complaintFilter !== 'ALL' && item.status !== complaintFilter) {
        return false
      }
      if (
        complaintCategoryFilter !== 'ALL' &&
        item.category !== complaintCategoryFilter
      ) {
        return false
      }
      if (!query) return true
      return (
        (item.id || '').toLowerCase().includes(query) ||
        (item.bookingId || '').toLowerCase().includes(query) ||
        (item.customerName || '').toLowerCase().includes(query) ||
        (item.providerName || '').toLowerCase().includes(query) ||
        (item.serviceName || '').toLowerCase().includes(query) ||
        (item.subject || '').toLowerCase().includes(query)
      )
    })

    return matches.sort((a, b) => {
      const cmp = (a.createdAt || '').localeCompare(b.createdAt || '')
      return complaintSortOrder === 'OLDEST' ? cmp : -cmp
    })
  }, [
    complaints,
    complaintFilter,
    complaintCategoryFilter,
    complaintSearch,
    complaintSortOrder
  ])

  const filteredBookings = useMemo(() => {
    const query = bookingSearch.trim().toLowerCase()
    return bookings.filter((booking) => {
      if (bookingFilter !== 'ALL' && booking.status !== bookingFilter) {
        return false
      }
      if (!query) return true
      return (
        (booking.id || '').toLowerCase().includes(query) ||
        (booking.serviceName || '').toLowerCase().includes(query) ||
        (booking.providerName || '').toLowerCase().includes(query) ||
        (booking.customerName || '').toLowerCase().includes(query) ||
        (booking.date || '').toLowerCase().includes(query)
      )
    })
  }, [bookings, bookingFilter, bookingSearch])

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-off-white flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-6 md:px-8 py-12">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-sage rounded w-64" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-24 bg-sage rounded-xl" />
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  if (currentUser.accountType !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-off-white flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full bg-white border border-border rounded-2xl p-8 text-center">
            <p className="text-primary text-xs font-semibold uppercase tracking-wider">
              Access Restricted
            </p>
            <h1 className="text-2xl font-bold text-charcoal mt-2">
              Admin dashboard only
            </h1>
            <p className="text-sm text-muted mt-3 leading-relaxed">
              Only authorized administrator accounts can access platform
              management tools.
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

  const statCards = overview
    ? [
        { label: 'Total users', value: overview.totalUsers },
        { label: 'Customers', value: overview.totalCustomers },
        { label: 'Providers', value: overview.totalProviders },
        {
          label: 'Pending approvals',
          value: overview.pendingProviderApprovals,
          highlight: overview.pendingProviderApprovals > 0
        },
        { label: 'Total services', value: overview.totalServices },
        { label: 'Active services', value: overview.activeServices },
        { label: 'Total bookings', value: overview.totalBookings }
      ]
    : []

  return (
    <div className="min-h-screen bg-off-white flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar */}
          <aside className="lg:col-span-3 bg-white border border-border rounded-2xl p-4 lg:sticky lg:top-24">
            <div className="hidden lg:block px-3 pb-4 mb-3 border-b border-border">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Admin Console
              </p>
              <p className="text-base font-semibold text-charcoal mt-1 truncate">
                {currentUser.name}
              </p>
              <p className="text-xs text-muted truncate">{currentUser.email}</p>
            </div>

            <nav
              aria-label="Admin dashboard sections"
              className="flex lg:flex-col gap-2 overflow-x-auto"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id
                const pendingBadge =
                  item.id === 'providers' &&
                  overview?.pendingProviderApprovals > 0
                    ? overview.pendingProviderApprovals
                    : item.id === 'complaints' &&
                        (complaintSummary?.open || 0) +
                          (complaintSummary?.underReview || 0) >
                          0
                      ? (complaintSummary?.open || 0) +
                        (complaintSummary?.underReview || 0)
                      : 0

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id)
                      setFeedback({ type: '', message: '' })
                    }}
                    className={`px-4 py-2.5 rounded-lg text-sm font-medium text-left whitespace-nowrap transition-colors flex items-center justify-between gap-2 ${
                      isActive
                        ? 'bg-sage text-primary border border-primary/20'
                        : 'text-charcoal hover:bg-off-white border border-transparent'
                    }`}
                  >
                    <span>{item.label}</span>
                    {pendingBadge > 0 && (
                      <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                        {pendingBadge}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-9 min-w-0 space-y-6">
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

            {loadError && (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <p className="text-sm text-red-700">{loadError}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => loadAdminData(currentUser)}
                >
                  Retry
                </Button>
              </div>
            )}

            {/* OVERVIEW */}
            {activeSection === 'overview' && (
              <>
                <div className="bg-sage border border-border rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                      Platform Overview
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-bold text-charcoal mt-1">
                      Welcome, {currentUser.name.split(' ')[0]}
                    </h1>
                    <p className="text-sm text-muted mt-1.5">
                      Monitor users, review pending provider requests, and
                      oversee services and bookings across ServeEase.
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setActiveSection('providers')}
                  >
                    Review Providers
                  </Button>
                </div>

                {isLoading || !overview ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 animate-pulse">
                    {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                      <div key={i} className="h-24 bg-sage rounded-xl" />
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                      {statCards.map((card) => (
                        <div
                          key={card.label}
                          className={`rounded-xl p-5 border ${
                            card.highlight
                              ? 'bg-amber-50/70 border-amber-200'
                              : 'bg-white border-border'
                          }`}
                        >
                          <p className="text-xs font-medium text-muted">
                            {card.label}
                          </p>
                          <p className="text-3xl font-bold text-charcoal mt-2">
                            {card.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Booking Status Breakdown */}
                    <section className="bg-white border border-border rounded-2xl p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                        <h2 className="text-lg font-semibold text-charcoal">
                          Bookings by status
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveSection('bookings')}
                          className="text-sm font-semibold text-primary hover:underline"
                        >
                          View all bookings →
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                        {BOOKING_STATUS_ORDER.map((status) => (
                          <div
                            key={status}
                            className="rounded-xl bg-off-white border border-border p-3.5 text-center"
                          >
                            <BookingStatusBadge status={status} />
                            <p className="text-2xl font-bold text-charcoal mt-2.5">
                              {overview.bookingCounts[status] ?? 0}
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* Recent Activity (only real timestamped events) */}
                    <section className="bg-white border border-border rounded-2xl p-6">
                      <h2 className="text-lg font-semibold text-charcoal mb-4">
                        Recent activity
                      </h2>
                      {activity.length === 0 ? (
                        <p className="text-sm text-muted">
                          No timestamped platform activity recorded yet. New
                          registrations, provider reviews, and bookings will
                          appear here automatically.
                        </p>
                      ) : (
                        <ul className="divide-y divide-border">
                          {activity.map((event) => (
                            <li
                              key={event.id}
                              className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm"
                            >
                              <div>
                                <p className="font-medium text-charcoal">
                                  {event.title}
                                </p>
                                <p className="text-xs text-muted">
                                  {event.detail}
                                </p>
                              </div>
                              <span className="text-xs text-muted whitespace-nowrap">
                                {formatTimestamp(event.timestamp)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  </>
                )}
              </>
            )}

            {/* PROVIDERS */}
            {activeSection === 'providers' && (
              <section className="space-y-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
                    Provider Management
                  </h1>
                  <p className="text-sm text-muted mt-1">
                    Review registered providers and approve or reject pending
                    applications.
                  </p>
                </div>

                <div
                  className="flex flex-wrap items-center gap-2"
                  role="tablist"
                  aria-label="Filter providers by approval status"
                >
                  {PROVIDER_FILTERS.map((status) => (
                    <button
                      key={status}
                      type="button"
                      role="tab"
                      aria-selected={providerFilter === status}
                      onClick={() => setProviderFilter(status)}
                      className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                        providerFilter === status
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-charcoal border-border hover:border-primary hover:text-primary'
                      }`}
                    >
                      {status === 'ALL' ? 'All' : status}
                    </button>
                  ))}
                </div>

                {isLoading ? (
                  <div className="space-y-3 animate-pulse">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-32 bg-sage rounded-2xl" />
                    ))}
                  </div>
                ) : filteredProviders.length === 0 ? (
                  <div className="bg-white border border-border rounded-2xl p-10 text-center">
                    <h2 className="text-lg font-semibold text-charcoal">
                      No providers match this filter
                    </h2>
                    <p className="text-sm text-muted mt-2">
                      Try selecting another status filter.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredProviders.map((provider) => {
                      const isPending = provider.approvalStatus === 'PENDING'
                      const isRejecting = rejectingProviderId === provider.id
                      const isBusy = actionProviderId === provider.id

                      return (
                        <article
                          key={provider.id}
                          className="bg-white border border-border rounded-2xl p-5 sm:p-6 space-y-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <h3 className="text-lg font-semibold text-charcoal">
                                {provider.name}
                              </h3>
                              <p className="text-xs text-muted mt-0.5">
                                {provider.city || 'City not set'} ·{' '}
                                {provider.experience || 'Experience not set'} ·{' '}
                                {provider.serviceCount}{' '}
                                {provider.serviceCount === 1
                                  ? 'service'
                                  : 'services'}
                              </p>
                            </div>
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
                                APPROVAL_STYLES[provider.approvalStatus] ||
                                'bg-off-white text-charcoal border-border'
                              }`}
                            >
                              {provider.approvalStatus}
                            </span>
                          </div>

                          {provider.bio && (
                            <p className="text-sm text-muted leading-relaxed">
                              {provider.bio}
                            </p>
                          )}

                          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm bg-off-white border border-border rounded-xl p-3.5">
                            <div>
                              <dt className="text-xs text-muted">Service areas</dt>
                              <dd className="font-medium text-charcoal">
                                {provider.serviceAreas || 'Not specified'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-muted">Account owner</dt>
                              <dd className="font-medium text-charcoal">
                                {provider.ownerName || 'Seeded demo provider'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-muted">Contact email</dt>
                              <dd className="font-medium text-charcoal truncate">
                                {provider.ownerEmail || '—'}
                              </dd>
                            </div>
                          </dl>

                          {provider.approvalStatus === 'REJECTED' &&
                            provider.rejectionReason && (
                              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                                <span className="font-semibold">
                                  Rejection reason:{' '}
                                </span>
                                {provider.rejectionReason}
                              </p>
                            )}

                          {provider.reviewedAt && (
                            <p className="text-xs text-muted">
                              Reviewed on {formatTimestamp(provider.reviewedAt)}
                            </p>
                          )}

                          {isPending && !isRejecting && (
                            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
                              <Button
                                type="button"
                                size="sm"
                                variant="primary"
                                disabled={isBusy}
                                onClick={() => handleApproveProvider(provider)}
                              >
                                {isBusy ? 'Approving...' : 'Approve Provider'}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                disabled={isBusy}
                                onClick={() => {
                                  setRejectingProviderId(provider.id)
                                  setRejectionReason('')
                                  setFeedback({ type: '', message: '' })
                                }}
                                className="border-red-200 text-red-700 hover:border-red-400 hover:text-red-800"
                              >
                                Reject
                              </Button>
                            </div>
                          )}

                          {isPending && isRejecting && (
                            <form
                              onSubmit={(e) =>
                                handleConfirmRejectProvider(e, provider)
                              }
                              className="pt-3 border-t border-border space-y-3"
                            >
                              <label
                                htmlFor={`reject-${provider.id}`}
                                className="block text-sm font-medium text-charcoal"
                              >
                                Rejection reason (required)
                              </label>
                              <textarea
                                id={`reject-${provider.id}`}
                                rows={2}
                                value={rejectionReason}
                                onChange={(e) =>
                                  setRejectionReason(e.target.value)
                                }
                                placeholder="Explain why this application is being rejected..."
                                className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                              />
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  type="submit"
                                  size="sm"
                                  disabled={isBusy}
                                  className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-60"
                                >
                                  {isBusy ? 'Rejecting...' : 'Confirm Reject'}
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => {
                                    setRejectingProviderId('')
                                    setRejectionReason('')
                                  }}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </form>
                          )}
                        </article>
                      )
                    })}
                  </div>
                )}
              </section>
            )}

            {/* USERS */}
            {activeSection === 'users' && (
              <section className="space-y-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
                    User Management
                  </h1>
                  <p className="text-sm text-muted mt-1">
                    Inspect registered customers and providers. Sensitive
                    credentials are never exposed.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search by name, email, phone, or business..."
                    aria-label="Search users"
                    className="flex-1 px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal placeholder:text-muted/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    {USER_FILTERS.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setUserFilter(role)}
                        className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
                          userFilter === role
                            ? 'bg-primary text-white border-primary'
                            : 'bg-white text-charcoal border-border hover:border-primary hover:text-primary'
                        }`}
                      >
                        {role === 'ALL' ? 'All' : role}
                      </button>
                    ))}
                  </div>
                </div>

                {isLoading ? (
                  <div className="h-48 bg-sage rounded-2xl animate-pulse" />
                ) : filteredUsers.length === 0 ? (
                  <div className="bg-white border border-border rounded-2xl p-10 text-center">
                    <h2 className="text-lg font-semibold text-charcoal">
                      No users found
                    </h2>
                    <p className="text-sm text-muted mt-2">
                      {users.length === 0
                        ? 'No user accounts have been registered in this browser yet.'
                        : 'Try clearing your search or selecting another account type.'}
                    </p>
                  </div>
                ) : (
                  <div className="bg-white border border-border rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-off-white border-b border-border text-xs uppercase tracking-wider text-muted">
                          <tr>
                            <th className="px-5 py-3.5 font-semibold">User</th>
                            <th className="px-5 py-3.5 font-semibold">Role</th>
                            <th className="px-5 py-3.5 font-semibold">Phone</th>
                            <th className="px-5 py-3.5 font-semibold">
                              Provider Status
                            </th>
                            <th className="px-5 py-3.5 font-semibold">Joined</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {filteredUsers.map((user) => (
                            <tr key={user.id} className="hover:bg-off-white/60">
                              <td className="px-5 py-3.5">
                                <p className="font-medium text-charcoal">
                                  {user.name}
                                </p>
                                <p className="text-xs text-muted">{user.email}</p>
                                {user.providerBusinessName && (
                                  <p className="text-xs text-primary mt-0.5">
                                    {user.providerBusinessName}
                                  </p>
                                )}
                              </td>
                              <td className="px-5 py-3.5">
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-off-white border border-border text-xs font-semibold text-charcoal">
                                  {user.accountType}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-muted">
                                {user.phone || '—'}
                              </td>
                              <td className="px-5 py-3.5">
                                {user.providerApprovalStatus ? (
                                  <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
                                      APPROVAL_STYLES[
                                        user.providerApprovalStatus
                                      ] || 'bg-off-white border-border'
                                    }`}
                                  >
                                    {user.providerApprovalStatus}
                                  </span>
                                ) : (
                                  <span className="text-muted">—</span>
                                )}
                              </td>
                              <td className="px-5 py-3.5 text-xs text-muted whitespace-nowrap">
                                {user.createdAt
                                  ? formatTimestamp(user.createdAt)
                                  : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* SERVICES */}
            {activeSection === 'services' && (
              <section className="space-y-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
                    Service Management
                  </h1>
                  <p className="text-sm text-muted mt-1">
                    Platform-wide overview of active and inactive services
                    across all providers.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={serviceSearch}
                    onChange={(e) => setServiceSearch(e.target.value)}
                    placeholder="Search by service, provider, category, or city..."
                    aria-label="Search services"
                    className="flex-1 px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal placeholder:text-muted/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    {SERVICE_FILTERS.map((filter) => (
                      <button
                        key={filter}
                        type="button"
                        onClick={() => setServiceFilter(filter)}
                        className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
                          serviceFilter === filter
                            ? 'bg-primary text-white border-primary'
                            : 'bg-white text-charcoal border-border hover:border-primary hover:text-primary'
                        }`}
                      >
                        {filter === 'ALL'
                          ? 'All'
                          : filter === 'ACTIVE'
                            ? 'Active'
                            : 'Inactive'}
                      </button>
                    ))}
                  </div>
                </div>

                {isLoading ? (
                  <div className="h-48 bg-sage rounded-2xl animate-pulse" />
                ) : filteredServices.length === 0 ? (
                  <div className="bg-white border border-border rounded-2xl p-10 text-center">
                    <h2 className="text-lg font-semibold text-charcoal">
                      No matching services
                    </h2>
                    <p className="text-sm text-muted mt-2">
                      Try adjusting your search query or status filter.
                    </p>
                  </div>
                ) : (
                  <div className="bg-white border border-border rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-off-white border-b border-border text-xs uppercase tracking-wider text-muted">
                          <tr>
                            <th className="px-5 py-3.5 font-semibold">
                              Service
                            </th>
                            <th className="px-5 py-3.5 font-semibold">
                              Provider
                            </th>
                            <th className="px-5 py-3.5 font-semibold">
                              Category
                            </th>
                            <th className="px-5 py-3.5 font-semibold">
                              Price / Duration
                            </th>
                            <th className="px-5 py-3.5 font-semibold">
                              Status
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {filteredServices.map((service) => (
                            <tr
                              key={service.id}
                              className="hover:bg-off-white/60"
                            >
                              <td className="px-5 py-3.5">
                                <p className="font-medium text-charcoal">
                                  {service.name}
                                </p>
                                <p className="text-xs text-muted">
                                  {service.location || '—'}
                                </p>
                              </td>
                              <td className="px-5 py-3.5">
                                <p className="text-charcoal">
                                  {service.providerName}
                                </p>
                                <p className="text-xs text-muted">
                                  {service.providerApprovalStatus}
                                </p>
                              </td>
                              <td className="px-5 py-3.5 text-muted">
                                {service.category}
                              </td>
                              <td className="px-5 py-3.5 whitespace-nowrap">
                                <p className="font-semibold text-charcoal">
                                  ₹{Number(service.price).toLocaleString('en-IN')}
                                </p>
                                <p className="text-xs text-muted">
                                  {service.duration}
                                </p>
                              </td>
                              <td className="px-5 py-3.5">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                    service.isActive !== false
                                      ? 'bg-sage text-primary border-primary/20'
                                      : 'bg-off-white text-muted border-border'
                                  }`}
                                >
                                  {service.isActive !== false
                                    ? 'Active'
                                    : 'Inactive'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* BOOKINGS */}
            {activeSection === 'bookings' && (
              <section className="space-y-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
                    Booking Monitoring
                  </h1>
                  <p className="text-sm text-muted mt-1">
                    Read-only platform-wide view of bookings across customers
                    and providers.
                  </p>
                </div>

                <div className="space-y-3">
                  <input
                    type="text"
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="Search by booking ID, customer, provider, service, or date..."
                    aria-label="Search bookings"
                    className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal placeholder:text-muted/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    {BOOKING_FILTERS.map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setBookingFilter(status)}
                        className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
                          bookingFilter === status
                            ? 'bg-primary text-white border-primary'
                            : 'bg-white text-charcoal border-border hover:border-primary hover:text-primary'
                        }`}
                      >
                        {status === 'ALL' ? 'All' : status}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedBooking && (
                  <div className="bg-white border border-primary/25 rounded-2xl p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono text-muted">
                          {selectedBooking.id}
                        </p>
                        <h2 className="text-lg font-semibold text-charcoal mt-0.5">
                          {selectedBooking.serviceName}
                        </h2>
                      </div>
                      <div className="flex items-center gap-3">
                        <BookingStatusBadge status={selectedBooking.status} />
                        <button
                          type="button"
                          onClick={() => setSelectedBooking(null)}
                          className="text-xs font-medium text-muted hover:text-charcoal"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-off-white border border-border rounded-xl p-4">
                      <div>
                        <dt className="text-xs text-muted">Customer</dt>
                        <dd className="font-medium text-charcoal">
                          {selectedBooking.customerName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">Provider</dt>
                        <dd className="font-medium text-charcoal">
                          {selectedBooking.providerName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">Price snapshot</dt>
                        <dd className="font-semibold text-charcoal">
                          ₹
                          {Number(
                            selectedBooking.priceSnapshot || 0
                          ).toLocaleString('en-IN')}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">Date</dt>
                        <dd className="font-medium text-charcoal">
                          {selectedBooking.date}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">Time</dt>
                        <dd className="font-medium text-charcoal">
                          {bookingService.formatTime(selectedBooking.startTime)}{' '}
                          – {bookingService.formatTime(selectedBooking.endTime)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">Location</dt>
                        <dd className="font-medium text-charcoal">
                          {selectedBooking.location || '—'}
                        </dd>
                      </div>
                    </dl>
                    {selectedBooking.note && (
                      <p className="text-sm text-charcoal">
                        <span className="font-medium text-muted">
                          Customer note:{' '}
                        </span>
                        {selectedBooking.note}
                      </p>
                    )}
                    {(selectedBooking.rejectionReason ||
                      selectedBooking.cancellationReason) && (
                      <p className="text-sm text-muted">
                        <span className="font-medium text-charcoal">
                          {selectedBooking.rejectionReason
                            ? 'Rejection reason: '
                            : 'Cancellation reason: '}
                        </span>
                        {selectedBooking.rejectionReason ||
                          selectedBooking.cancellationReason}
                      </p>
                    )}
                  </div>
                )}

                {isLoading ? (
                  <div className="h-48 bg-sage rounded-2xl animate-pulse" />
                ) : filteredBookings.length === 0 ? (
                  <div className="bg-white border border-border rounded-2xl p-10 text-center">
                    <h2 className="text-lg font-semibold text-charcoal">
                      No bookings found
                    </h2>
                    <p className="text-sm text-muted mt-2">
                      {bookings.length === 0
                        ? 'No bookings have been created yet.'
                        : 'Try adjusting your search or status filter.'}
                    </p>
                  </div>
                ) : (
                  <div className="bg-white border border-border rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-off-white border-b border-border text-xs uppercase tracking-wider text-muted">
                          <tr>
                            <th className="px-5 py-3.5 font-semibold">
                              Booking
                            </th>
                            <th className="px-5 py-3.5 font-semibold">
                              Customer
                            </th>
                            <th className="px-5 py-3.5 font-semibold">
                              Provider
                            </th>
                            <th className="px-5 py-3.5 font-semibold">
                              Schedule
                            </th>
                            <th className="px-5 py-3.5 font-semibold">Price</th>
                            <th className="px-5 py-3.5 font-semibold">
                              Status
                            </th>
                            <th className="px-5 py-3.5 font-semibold" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {filteredBookings.map((booking) => (
                            <tr
                              key={booking.id}
                              className="hover:bg-off-white/60"
                            >
                              <td className="px-5 py-3.5">
                                <p className="font-mono text-xs text-muted">
                                  {booking.id}
                                </p>
                                <p className="font-medium text-charcoal">
                                  {booking.serviceName}
                                </p>
                              </td>
                              <td className="px-5 py-3.5 text-charcoal">
                                {booking.customerName}
                              </td>
                              <td className="px-5 py-3.5 text-charcoal">
                                {booking.providerName}
                              </td>
                              <td className="px-5 py-3.5 whitespace-nowrap text-xs text-muted">
                                <p className="text-charcoal font-medium">
                                  {booking.date}
                                </p>
                                <p>
                                  {bookingService.formatTime(booking.startTime)}{' '}
                                  – {bookingService.formatTime(booking.endTime)}
                                </p>
                              </td>
                              <td className="px-5 py-3.5 font-semibold text-charcoal whitespace-nowrap">
                                ₹
                                {Number(
                                  booking.priceSnapshot || 0
                                ).toLocaleString('en-IN')}
                              </td>
                              <td className="px-5 py-3.5">
                                <BookingStatusBadge status={booking.status} />
                              </td>
                              <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setSelectedBooking(booking)}
                                  className="text-xs font-semibold text-primary hover:underline"
                                >
                                  Details
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            )}
            {/* COMPLAINTS */}
            {activeSection === 'complaints' && (
              <section className="space-y-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-charcoal">
                    Complaint Management
                  </h1>
                  <p className="text-sm text-muted mt-1">
                    Investigate booking-linked customer complaints, add
                    administrative responses, and record resolutions.
                  </p>
                </div>

                {complaintSummary && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {[
                      { label: 'Total', value: complaintSummary.total },
                      {
                        label: 'Open',
                        value: complaintSummary.open,
                        highlight: complaintSummary.open > 0
                      },
                      {
                        label: 'Under Review',
                        value: complaintSummary.underReview
                      },
                      { label: 'Resolved', value: complaintSummary.resolved },
                      { label: 'Rejected', value: complaintSummary.rejected }
                    ].map((card) => (
                      <div
                        key={card.label}
                        className={`rounded-xl p-4 border ${
                          card.highlight
                            ? 'bg-amber-50/70 border-amber-200'
                            : 'bg-white border-border'
                        }`}
                      >
                        <p className="text-xs font-medium text-muted">
                          {card.label}
                        </p>
                        <p className="text-2xl font-bold text-charcoal mt-1.5">
                          {card.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={complaintSearch}
                      onChange={(e) => setComplaintSearch(e.target.value)}
                      placeholder="Search by complaint ID, booking ID, customer, provider, or service..."
                      aria-label="Search complaints"
                      className="flex-1 px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal placeholder:text-muted/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                    />
                    <select
                      value={complaintCategoryFilter}
                      onChange={(e) =>
                        setComplaintCategoryFilter(e.target.value)
                      }
                      aria-label="Filter complaints by category"
                      className="px-3.5 py-2.5 rounded-lg border border-border bg-white text-sm text-charcoal outline-none focus:border-primary"
                    >
                      <option value="ALL">All categories</option>
                      {complaintService.getCategories().map((cat) => (
                        <option key={cat.code} value={cat.code}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={complaintSortOrder}
                      onChange={(e) => setComplaintSortOrder(e.target.value)}
                      aria-label="Sort complaints by submission date"
                      className="px-3.5 py-2.5 rounded-lg border border-border bg-white text-sm text-charcoal outline-none focus:border-primary"
                    >
                      <option value="NEWEST">Newest first</option>
                      <option value="OLDEST">Oldest first</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {COMPLAINT_FILTERS.map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setComplaintFilter(status)}
                        className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
                          complaintFilter === status
                            ? 'bg-primary text-white border-primary'
                            : 'bg-white text-charcoal border-border hover:border-primary hover:text-primary'
                        }`}
                      >
                        {status === 'ALL' ? 'All' : status}
                      </button>
                    ))}
                  </div>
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
                          Category:{' '}
                          <span className="font-medium text-charcoal">
                            {complaintService.getCategoryLabel(
                              selectedComplaint.category
                            )}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <ComplaintStatusBadge
                          status={selectedComplaint.status}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedComplaint(null)
                            setComplaintActionStatus('')
                            setAdminResponseInput('')
                          }}
                          className="text-xs font-medium text-muted hover:text-charcoal"
                        >
                          Close
                        </button>
                      </div>
                    </div>

                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-off-white border border-border rounded-xl p-4">
                      <div>
                        <dt className="text-xs text-muted">Customer</dt>
                        <dd className="font-medium text-charcoal">
                          {selectedComplaint.customerName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">Provider</dt>
                        <dd className="font-medium text-charcoal">
                          {selectedComplaint.providerName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">Service</dt>
                        <dd className="font-medium text-charcoal">
                          {selectedComplaint.serviceName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">Booking status</dt>
                        <dd className="mt-1">
                          {selectedComplaint.bookingStatus ? (
                            <BookingStatusBadge
                              status={selectedComplaint.bookingStatus}
                            />
                          ) : (
                            '—'
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">Booking schedule</dt>
                        <dd className="font-medium text-charcoal">
                          {selectedComplaint.bookingDate
                            ? `${selectedComplaint.bookingDate} (${bookingService.formatTime(selectedComplaint.bookingStartTime)})`
                            : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted">Price snapshot</dt>
                        <dd className="font-semibold text-charcoal">
                          {selectedComplaint.bookingPriceSnapshot !== null
                            ? `₹${Number(selectedComplaint.bookingPriceSnapshot).toLocaleString('en-IN')}`
                            : '—'}
                        </dd>
                      </div>
                    </dl>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Customer Description
                      </p>
                      <p className="text-sm text-charcoal mt-1.5 leading-relaxed">
                        {selectedComplaint.description}
                      </p>
                    </div>

                    {selectedComplaint.adminResponse && (
                      <div className="rounded-xl bg-sage border border-primary/20 p-4 text-sm">
                        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                          Administrative Response
                        </p>
                        <p className="text-charcoal mt-1.5 leading-relaxed">
                          {selectedComplaint.adminResponse}
                        </p>
                      </div>
                    )}

                    {/* Status Transitions */}
                    {complaintService.getAllowedAdminTransitions(
                      selectedComplaint.status
                    ).length > 0 && (
                      <div className="pt-4 border-t border-border space-y-3">
                        {!complaintActionStatus ? (
                          <div className="flex flex-wrap gap-2">
                            {complaintService
                              .getAllowedAdminTransitions(
                                selectedComplaint.status
                              )
                              .map((nextStatus) => {
                                const isReject = nextStatus === 'REJECTED'
                                return (
                                  <Button
                                    key={nextStatus}
                                    type="button"
                                    size="sm"
                                    variant={isReject ? 'secondary' : 'primary'}
                                    disabled={isUpdatingComplaint}
                                    onClick={() => {
                                      if (nextStatus === 'UNDER_REVIEW') {
                                        handleUpdateComplaintStatus({
                                          complaintId: selectedComplaint.id,
                                          nextStatus: 'UNDER_REVIEW'
                                        })
                                      } else {
                                        setComplaintActionStatus(nextStatus)
                                        setAdminResponseInput('')
                                      }
                                    }}
                                    className={
                                      isReject
                                        ? 'border-red-200 text-red-700 hover:border-red-400 hover:text-red-800'
                                        : ''
                                    }
                                  >
                                    {COMPLAINT_TRANSITION_LABELS[nextStatus]}
                                  </Button>
                                )
                              })}
                          </div>
                        ) : (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault()
                              handleUpdateComplaintStatus({
                                complaintId: selectedComplaint.id,
                                nextStatus: complaintActionStatus,
                                responseText: adminResponseInput
                              })
                            }}
                            className="space-y-3"
                          >
                            <label
                              htmlFor="admin-complaint-response"
                              className="block text-sm font-medium text-charcoal"
                            >
                              Written administrative response (required to mark
                              as {complaintActionStatus})
                            </label>
                            <textarea
                              id="admin-complaint-response"
                              rows={3}
                              value={adminResponseInput}
                              onChange={(e) =>
                                setAdminResponseInput(
                                  e.target.value.slice(
                                    0,
                                    complaintService.getLimits().adminResponse
                                  )
                                )
                              }
                              placeholder="Provide a clear explanation of the investigation outcome..."
                              className="w-full px-4 py-2.5 rounded-lg border border-border bg-white text-charcoal outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                            />
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="submit"
                                size="sm"
                                disabled={isUpdatingComplaint}
                                className={
                                  complaintActionStatus === 'REJECTED'
                                    ? 'bg-red-600 hover:bg-red-700 text-white'
                                    : ''
                                }
                              >
                                {isUpdatingComplaint
                                  ? 'Saving...'
                                  : `Confirm ${complaintActionStatus === 'RESOLVED' ? 'Resolution' : 'Rejection'}`}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  setComplaintActionStatus('')
                                  setAdminResponseInput('')
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </form>
                        )}
                      </div>
                    )}

                    <div className="pt-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
                        Complaint History
                      </h3>
                      <ComplaintHistoryTimeline
                        history={selectedComplaint.history}
                      />
                    </div>
                  </div>
                )}

                {isLoading ? (
                  <div className="h-48 bg-sage rounded-2xl animate-pulse" />
                ) : filteredComplaints.length === 0 ? (
                  <div className="bg-white border border-border rounded-2xl p-10 text-center">
                    <h2 className="text-lg font-semibold text-charcoal">
                      No complaints found
                    </h2>
                    <p className="text-sm text-muted mt-2">
                      {complaints.length === 0
                        ? 'No customer complaints have been submitted yet.'
                        : 'Try adjusting your search or filter selections.'}
                    </p>
                  </div>
                ) : (
                  <div className="bg-white border border-border rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-off-white border-b border-border text-xs uppercase tracking-wider text-muted">
                          <tr>
                            <th className="px-5 py-3.5 font-semibold">
                              Complaint
                            </th>
                            <th className="px-5 py-3.5 font-semibold">
                              Booking / Service
                            </th>
                            <th className="px-5 py-3.5 font-semibold">
                              Customer
                            </th>
                            <th className="px-5 py-3.5 font-semibold">
                              Category
                            </th>
                            <th className="px-5 py-3.5 font-semibold">
                              Status
                            </th>
                            <th className="px-5 py-3.5 font-semibold" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {filteredComplaints.map((item) => (
                            <tr key={item.id} className="hover:bg-off-white/60">
                              <td className="px-5 py-3.5">
                                <p className="font-mono text-xs text-muted">
                                  {item.id}
                                </p>
                                <p className="font-medium text-charcoal">
                                  {item.subject}
                                </p>
                              </td>
                              <td className="px-5 py-3.5">
                                <p className="text-charcoal">
                                  {item.serviceName}
                                </p>
                                <p className="font-mono text-xs text-muted">
                                  {item.bookingId}
                                </p>
                              </td>
                              <td className="px-5 py-3.5 text-charcoal">
                                {item.customerName}
                              </td>
                              <td className="px-5 py-3.5 text-xs text-muted">
                                {complaintService.getCategoryLabel(
                                  item.category
                                )}
                              </td>
                              <td className="px-5 py-3.5">
                                <ComplaintStatusBadge status={item.status} />
                              </td>
                              <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedComplaint(item)
                                    setComplaintActionStatus('')
                                    setAdminResponseInput('')
                                  }}
                                  className="text-xs font-semibold text-primary hover:underline"
                                >
                                  Inspect
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default AdminDashboard
