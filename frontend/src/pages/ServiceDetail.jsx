import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Button from '../components/Button'
import { serviceService } from '../services/serviceService'

function ServiceDetail() {
  const { id } = useParams()
  const [service, setService] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [showBookingNotice, setShowBookingNotice] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadService() {
      setIsLoading(true)
      setError('')
      setShowBookingNotice(false)

      try {
        const result = await serviceService.getServiceById(id)
        if (!cancelled) {
          setService(result)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Unable to load service details.')
          setService(null)
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadService()

    return () => {
      cancelled = true
    }
  }, [id])

  return (
    <div className="min-h-screen bg-off-white flex flex-col">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-6 md:px-8 py-10">
          <Link
            to="/services"
            className="inline-flex items-center text-sm font-medium text-muted hover:text-primary transition-colors"
          >
            ← Back to services
          </Link>

          {isLoading ? (
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8 animate-pulse">
              <div className="lg:col-span-2 space-y-5">
                <div className="h-72 rounded-2xl bg-sage" />
                <div className="h-8 bg-sage rounded w-2/3" />
                <div className="h-4 bg-sage rounded w-full" />
                <div className="h-4 bg-sage rounded w-5/6" />
              </div>
              <div className="h-72 rounded-2xl bg-sage" />
            </div>
          ) : error ? (
            <div
              role="alert"
              className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-10 text-center"
            >
              <h1 className="text-xl font-bold text-red-800">
                Unable to load service
              </h1>
              <p className="text-sm text-red-700 mt-2">{error}</p>
              <Button to="/services" variant="secondary" size="sm" className="mt-6">
                Return to Browse Services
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
                The service you&apos;re looking for may have been removed or the
                link might be incorrect.
              </p>
              <Button to="/services" variant="primary" size="sm" className="mt-6">
                Browse all services
              </Button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              {/* Left Column: Details */}
              <div className="lg:col-span-2 space-y-8">
                <div className="rounded-2xl overflow-hidden border border-border bg-sage">
                  <img
                    src={service.image}
                    alt={service.name}
                    className="w-full h-64 sm:h-80 object-cover object-[center_25%]"
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-sage border border-primary/15 text-xs font-semibold text-primary">
                      {service.category}
                    </span>
                    <span className="text-sm text-muted">
                      {service.location}
                    </span>
                  </div>

                  <h1 className="text-3xl md:text-4xl font-bold text-charcoal mt-4">
                    {service.name}
                  </h1>

                  <p className="text-base text-muted mt-4 leading-relaxed">
                    {service.description}
                  </p>
                </div>

                {/* Highlights */}
                {service.highlights?.length > 0 && (
                  <div className="bg-white border border-border rounded-2xl p-6">
                    <h2 className="text-lg font-semibold text-charcoal">
                      What&apos;s included
                    </h2>
                    <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {service.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm text-charcoal"
                        >
                          <span className="mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-sage text-primary text-xs font-bold shrink-0">
                            ✓
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Provider Card */}
                <div className="bg-white border border-border rounded-2xl p-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Service Provider
                  </p>
                  <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-semibold text-charcoal">
                        {service.providerName}
                      </h2>
                      <p className="text-sm text-muted mt-1">
                        {service.providerExperience} · Serving {service.location}
                      </p>
                    </div>
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-sage border border-border text-sm font-semibold text-charcoal">
                      {service.providerRating.toFixed(1)} ★
                    </span>
                  </div>
                  <p className="text-sm text-muted mt-4 leading-relaxed">
                    {service.providerBio}
                  </p>
                </div>
              </div>

              {/* Right Column: Summary & Book Now */}
              <aside className="lg:sticky lg:top-24 bg-white border border-border rounded-2xl p-6 space-y-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Estimated price
                  </p>
                  <p className="text-3xl font-bold text-charcoal mt-1">
                    ₹{service.price.toLocaleString('en-IN')}
                  </p>
                </div>

                <dl className="space-y-3 border-t border-b border-border py-4 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Category</dt>
                    <dd className="font-medium text-charcoal">
                      {service.category}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Duration</dt>
                    <dd className="font-medium text-charcoal">
                      {service.duration}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Location</dt>
                    <dd className="font-medium text-charcoal">
                      {service.location}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Provider</dt>
                    <dd className="font-medium text-charcoal text-right">
                      {service.providerName}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-3">
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={() => setShowBookingNotice(true)}
                  >
                    Book Now
                  </Button>
                  <Button to="/services" variant="secondary" fullWidth>
                    Browse other services
                  </Button>
                </div>

                {showBookingNotice && (
                  <div
                    role="status"
                    className="rounded-xl border border-primary/20 bg-sage p-4 text-sm text-charcoal"
                  >
                    <p className="font-semibold text-primary">
                      Booking flow coming next
                    </p>
                    <p className="text-muted mt-1 leading-relaxed">
                      Date/time selection and booking confirmation will be added
                      in the next batch (Batch 3).
                    </p>
                  </div>
                )}
              </aside>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default ServiceDetail
