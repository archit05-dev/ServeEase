import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Button from '../components/Button'
import ServiceCard from '../components/ServiceCard'
import { serviceService } from '../services/serviceService'

function Services() {
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedCategory = searchParams.get('category') || 'All'
  const searchQuery = searchParams.get('q') || ''

  const [categories, setCategories] = useState(['All'])
  const [services, setServices] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadCategories() {
      try {
        const list = await serviceService.getCategories()
        if (!cancelled) {
          setCategories(list)
        }
      } catch {
        if (!cancelled) {
          setCategories(['All'])
        }
      }
    }

    loadCategories()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadServices() {
      setIsLoading(true)
      setError('')

      try {
        const results = await serviceService.searchServices({
          query: searchQuery,
          category: selectedCategory
        })

        if (!cancelled) {
          setServices(results)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Unable to load services right now.')
          setServices([])
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadServices()

    return () => {
      cancelled = true
    }
  }, [searchQuery, selectedCategory])

  const handleCategoryChange = (category) => {
    const nextParams = new URLSearchParams(searchParams)
    if (category === 'All') {
      nextParams.delete('category')
    } else {
      nextParams.set('category', category)
    }
    setSearchParams(nextParams, { replace: true })
  }

  const handleQueryChange = (e) => {
    const nextValue = e.target.value

    const nextParams = new URLSearchParams(searchParams)
    if (!nextValue.trim()) {
      nextParams.delete('q')
    } else {
      nextParams.set('q', nextValue)
    }
    setSearchParams(nextParams, { replace: true })
  }

  const handleClearFilters = () => {
    setSearchParams({}, { replace: true })
  }

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || selectedCategory !== 'All'

  return (
    <div className="min-h-screen bg-off-white flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Page Header */}
        <section className="bg-sage border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-10 sm:py-12">
            <p className="text-primary font-semibold text-xs uppercase tracking-wider">
              Service Directory
            </p>
            <h1 className="text-3xl md:text-4xl font-bold text-charcoal mt-2">
              Browse local services
            </h1>
            <p className="text-muted text-base mt-3 max-w-2xl leading-relaxed">
              Explore trusted professionals for plumbing, electrical work,
              cleaning, and everyday home repairs. Compare options and find the
              right service for your home.
            </p>

            {/* Search & Category Filter Bar */}
            <div className="mt-8 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 max-w-2xl">
                <div className="relative flex-1">
                  <svg
                    className="w-5 h-5 text-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15z"
                    />
                  </svg>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={handleQueryChange}
                    placeholder="Search by service name or provider..."
                    aria-label="Search services"
                    className="w-full pl-11 pr-4 py-3 rounded-lg border border-border bg-white text-charcoal placeholder:text-muted/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-colors"
                  />
                </div>

                {hasActiveFilters && (
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={handleClearFilters}
                  >
                    Clear filters
                  </Button>
                )}
              </div>

              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Filter by category"
              >
                {categories.map((category) => {
                  const isActive = selectedCategory === category
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => handleCategoryChange(category)}
                      aria-pressed={isActive}
                      className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                        isActive
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-charcoal border-border hover:border-primary hover:text-primary'
                      }`}
                    >
                      {category}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Results Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-10 sm:py-12">
          {!isLoading && !error && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted">
                Showing{' '}
                <span className="font-semibold text-charcoal">
                  {services.length}
                </span>{' '}
                {services.length === 1 ? 'service' : 'services'}
                {selectedCategory !== 'All' && (
                  <>
                    {' '}
                    in{' '}
                    <span className="font-medium text-charcoal">
                      {selectedCategory}
                    </span>
                  </>
                )}
                {searchQuery.trim() && (
                  <>
                    {' '}
                    matching &ldquo;
                    <span className="font-medium text-charcoal">
                      {searchQuery.trim()}
                    </span>
                    &rdquo;
                  </>
                )}
              </p>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Reset all
                </button>
              )}
            </div>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div
                  key={item}
                  className="bg-white border border-border rounded-xl overflow-hidden animate-pulse"
                >
                  <div className="h-44 bg-sage" />
                  <div className="p-5 space-y-3">
                    <div className="h-5 bg-sage rounded w-3/4" />
                    <div className="h-4 bg-sage rounded w-1/2" />
                    <div className="h-4 bg-sage rounded w-full mt-4" />
                    <div className="h-4 bg-sage rounded w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center"
            >
              <h2 className="text-lg font-semibold text-red-800">
                Could not load services
              </h2>
              <p className="text-sm text-red-700 mt-2">{error}</p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-5"
                onClick={handleClearFilters}
              >
                Try again
              </Button>
            </div>
          ) : services.length === 0 ? (
            <div className="rounded-2xl border border-border bg-white p-12 text-center">
              <h2 className="text-xl font-semibold text-charcoal">
                No matching services found
              </h2>
              <p className="text-sm text-muted mt-2 max-w-md mx-auto">
                We couldn&apos;t find any services matching your current search
                or category filter. Try a different term or clear your filters.
              </p>
              {hasActiveFilters && (
                <Button
                  variant="primary"
                  size="sm"
                  className="mt-6"
                  onClick={handleClearFilters}
                >
                  Clear filters
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default Services
