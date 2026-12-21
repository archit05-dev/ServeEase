
import '../App.css'
import { Link } from 'react-router-dom'

function Home() {
  return (
    <div className="min-h-screen bg-surface">

      {/* Navbar */}
      <nav className="flex items-center justify-between px-8 py-5 bg-[#F1F5F1] border-b border-border">

        <h1 className="text-2xl font-bold text-primary">
          ServeEase<span className="text-charcoal">.</span>
        </h1>

        <div className="hidden md:flex items-center gap-8 text-sm text-charcoal">
          <a href="#" className="hover:text-primary">Home</a>
          <a href="#" className="hover:text-primary">Services</a>
          <a href="#" className="hover:text-primary">How it works</a>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to="/login"
            className="text-sm font-medium text-charcoal hover:text-primary"
          >
            Login
          </Link>

          <Link
            to="/register"
            className="bg-primary text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-primary-dark"
          >
            Get Started
          </Link>
        </div>

      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-8 py-20">

        <div className="relative min-h-[480px] flex items-center rounded-2xl overflow-hidden">

          {/* Background Image */}
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: "url('/hero-background.png')",
              backgroundSize: "115% auto",
              backgroundPosition: "left center"
            }}
          />

          {/* Light Overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#F1F5F1] via-[#F1F5F1]/70 to-transparent" />

          {/* Hero Content */}
          <div className="relative z-10 w-full max-w-3xl px-8 py-12 md:px-12">

            <p className="text-primary font-semibold text-sm mb-5 tracking-wide">
              YOUR LOCAL SERVICE PARTNER
            </p>

            <h2 className="text-5xl md:text-[56px] font-bold text-charcoal leading-tight">
              Reliable services.
              <br />
              Right at your doorstep.
            </h2>

            <p className="text-muted text-lg mt-6 max-w-xl leading-relaxed">
              Find trusted local professionals for your everyday needs.
              Book a service with ease and get things done without the hassle.
            </p>

            {/* Search */}
            <div className="mt-10 flex flex-col sm:flex-row gap-2 bg-[#F7F8F5] p-3 rounded-xl border border-border shadow-sm">

              <input
                type="text"
                placeholder="What service do you need?"
                className="flex-1 min-w-0 px-4 py-3 text-sm outline-none text-charcoal bg-transparent"
              />

              <input
                type="text"
                placeholder="Your location"
                className="flex-1 min-w-0 px-4 py-3 outline-none text-charcoal bg-transparent"
              />

              <button className="bg-primary text-white px-7 py-3 rounded-lg font-medium hover:bg-primary-dark">
                Search
              </button>

            </div>

          </div>

        </div>

      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-8 pb-24">

        <div className="mb-8">
          <h3 className="text-2xl font-bold text-charcoal">
            Explore our services
          </h3>

          <p className="text-muted mt-2">
            Find the right professional for your needs.
          </p>
        </div>


<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">

  {[
    {
      name: 'Plumbing',
      image: '/plumbing.png',
      description: 'Find trusted plumbing professionals'
    },
    {
      name: 'Electrical',
      image: '/electrical.png',
      description: 'Get reliable electrical assistance'
    },
    {
      name: 'Cleaning',
      image: '/cleaning.png',
      description: 'Keep your home fresh and clean'
    },
    {
      name: 'Other Services',
      image: '/other-services.png',
      description: 'Explore more home services'
    }
  ].map((category) => (

    <div
      key={category.name}
      className="bg-white border border-border rounded-xl overflow-hidden hover:shadow-md transition-shadow"
    >

      {/* Category Image */}
      <img
        src={category.image}
        alt={category.name}
        className="w-full h-44 object-cover object-[center_25%]"
      />

      {/* Category Details */}
      <div className="p-6">

        <h4 className="text-lg font-semibold text-charcoal">
          {category.name}
        </h4>

        <p className="text-muted text-sm mt-2">
          {category.description}
        </p>

        <button className="text-primary text-sm font-semibold mt-5">
          Explore →
        </button>

      </div>

    </div>

  ))}

</div>


      </section>

    </div>
  )
}

export default Home
