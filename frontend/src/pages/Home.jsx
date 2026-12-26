import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import Button from '../components/Button'
import CategoryCard from '../components/CategoryCard'

const CATEGORIES = [
  {
    name: 'Plumbing',
    categoryParam: 'Plumbing',
    image: '/plumbing.png',
    description: 'Find trusted plumbing professionals for leaks, repairs, and installations.'
  },
  {
    name: 'Electrical',
    categoryParam: 'Electrical',
    image: '/electrical.png',
    description: 'Get reliable electrical assistance for wiring, fixtures, and inspections.'
  },
  {
    name: 'Cleaning',
    categoryParam: 'Cleaning',
    image: '/cleaning.png',
    description: 'Keep your home fresh and spotless with vetted cleaning specialists.'
  },
  {
    name: 'Other Services',
    categoryParam: 'Other',
    image: '/other-services.png',
    description: 'Explore additional home maintenance, assembly, and repair services.'
  }
]

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Choose a service',
    image: '/step1.png',
    description:
      'Browse local categories like plumbing, electrical, cleaning, and everyday home repairs.'
  },
  {
    step: '02',
    title: 'Pick a time',
    image: '/step2.png',
    description:
      'Select a convenient date and time slot with a trusted professional in your area.'
  },
  {
    step: '03',
    title: 'Get it done',
    image: '/step3.png',
    description:
      'Confirm your booking and relax while your local service provider takes care of the job.'
  }
]

function Home() {
  const location = useLocation()

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '')
      const element = document.getElementById(targetId)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }, [location.hash])

  return (
    <div className="min-h-screen bg-off-white flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-12 md:py-16">
          <div className="relative min-h-[400px] sm:min-h-[440px] md:min-h-[480px] flex items-center rounded-2xl overflow-hidden border border-border">
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: "url('/hero-background.png')"
              }}
            />

            <div className="absolute inset-0 bg-gradient-to-r from-sage via-sage/85 to-sage/20" />

            <div className="relative z-10 w-full max-w-3xl px-5 py-10 sm:px-10 sm:py-12 md:px-12">
              <p className="text-primary font-semibold text-sm mb-4 tracking-wide uppercase">
                Your local service partner
              </p>

              <h1 className="text-3xl sm:text-5xl md:text-[56px] font-bold text-charcoal leading-tight">
                Reliable services.
                <br />
                Right at your doorstep.
              </h1>

              <p className="text-muted text-base sm:text-lg mt-6 max-w-xl leading-relaxed">
                Find trusted local professionals for your everyday needs.
                Book a service with ease and get things done without the hassle.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Button to="/register" variant="primary" size="md">
                  Get Started
                </Button>
                <Button to="/services" variant="secondary" size="md">
                  Explore Services
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Categories Section */}
        <section id="services" className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 pb-16 sm:pb-20 scroll-mt-24">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-charcoal">
                Explore our services
              </h2>
              <p className="text-muted mt-2">
                Find the right professional for your needs.
              </p>
            </div>
            <Button to="/services" variant="secondary" size="sm">
              View all services →
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CATEGORIES.map((category) => (
              <CategoryCard
                key={category.name}
                name={category.name}
                image={category.image}
                description={category.description}
                to={`/services?category=${encodeURIComponent(category.categoryParam)}`}
              />
            ))}
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="bg-white border-y border-border scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-16 sm:py-20">
            <div className="max-w-2xl mb-12">
              <p className="text-primary font-semibold text-sm tracking-wide uppercase mb-3">
                How it works
              </p>
              <h2 className="text-2xl md:text-3xl font-bold text-charcoal">
                Book trusted help in three simple steps
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-border bg-off-white overflow-hidden"
                >
                  <div className="h-52 sm:h-52 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="p-5">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-sage text-primary text-sm font-bold border border-primary/15">
                      {item.step}
                    </span>

                    <h3 className="text-lg font-semibold text-charcoal mt-4">
                      {item.title}
                    </h3>

                    <p className="text-sm text-muted mt-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-16 sm:py-20">
          <div className="rounded-2xl bg-[#E5EEE7] border border-[#D5E2D8] shadow-sm px-6 py-10 sm:px-8 sm:py-12 md:px-12 md:py-14 flex flex-col md:flex-row md:items-center md:justify-between gap-6">

            <div className="max-w-xl">
              <p className="text-primary text-sm font-semibold uppercase tracking-wide mb-3">
                Get started with ServeEase
              </p>

              <h2 className="text-2xl md:text-3xl font-bold text-charcoal">
                Ready to get things done?
              </h2>

              <p className="text-muted mt-3 text-sm md:text-base leading-relaxed">
                Join ServeEase as a customer to book local professionals,
                or register as a service provider to grow your business.
              </p>

              <p className="text-xs text-muted mt-5">
                Explore local services <span className="mx-2">·</span>
                Choose a convenient time <span className="mx-2">·</span>
                Get things done
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button to="/register" variant="primary" size="md">
                Create Account
              </Button>

              <Button to="/login" variant="secondary" size="md">
                Log In
              </Button>
            </div>

          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default Home
