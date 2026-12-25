import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { authService } from '../services/authService'
import BrandLogo from './BrandLogo'
import Button from './Button'

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    let cancelled = false

    async function loadCurrentUser() {
      const user = await authService.getCurrentUser()
      if (!cancelled) {
        setCurrentUser(user)
      }
    }

    loadCurrentUser()

    return () => {
      cancelled = true
    }
  }, [location.pathname])

  const handleSectionLink = (sectionId) => {
    setMenuOpen(false)

    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`)
      return
    }

    const element = document.getElementById(sectionId)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleLogout = async () => {
    await authService.logoutUser()
    setCurrentUser(null)
    setMenuOpen(false)
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-30 bg-sage/95 backdrop-blur-sm border-b border-border">
      <nav className="max-w-7xl mx-auto flex items-center justify-between px-6 md:px-8 py-4">
        <BrandLogo onClick={() => setMenuOpen(false)} />

        {/* Desktop Links */}
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-charcoal">
          <Link to="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <Link to="/services" className="hover:text-primary transition-colors">
            Services
          </Link>
          <button
            type="button"
            onClick={() => handleSectionLink('how-it-works')}
            className="hover:text-primary transition-colors"
          >
            How it works
          </button>
        </div>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-4">
          {currentUser ? (
            <>
              {currentUser.accountType === 'CUSTOMER' && (
                <Link
                  to="/dashboard"
                  className="text-sm font-medium text-charcoal hover:text-primary transition-colors"
                >
                  Dashboard
                </Link>
              )}
              {currentUser.accountType === 'PROVIDER' && (
                <Link
                  to="/provider/dashboard"
                  className="text-sm font-medium text-charcoal hover:text-primary transition-colors"
                >
                  Provider Dashboard
                </Link>
              )}
              {currentUser.accountType === 'ADMIN' && (
                <Link
                  to="/admin/dashboard"
                  className="text-sm font-medium text-charcoal hover:text-primary transition-colors"
                >
                  Admin Dashboard
                </Link>
              )}
              <span className="text-sm text-charcoal">
                Hi, <span className="font-semibold">{currentUser.name.split(' ')[0]}</span>
                <span className="ml-2 inline-block text-xs px-2.5 py-0.5 rounded-full bg-white border border-border text-muted">
                  {currentUser.accountType === 'PROVIDER'
                    ? 'Provider'
                    : currentUser.accountType === 'ADMIN'
                      ? 'Admin'
                      : 'Customer'}
                </span>
              </span>
              <Button variant="secondary" size="sm" onClick={handleLogout}>
                Log out
              </Button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-charcoal hover:text-primary transition-colors"
              >
                Login
              </Link>
              <Button to="/register" size="sm">
                Get Started
              </Button>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          className="md:hidden p-2 rounded-lg border border-border bg-white text-charcoal hover:border-primary transition-colors"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            {menuOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      </nav>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div className="md:hidden border-t border-border bg-white px-6 py-4 space-y-3">
          <div className="flex flex-col space-y-3 text-sm font-medium text-charcoal">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="hover:text-primary transition-colors"
            >
              Home
            </Link>
            <Link
              to="/services"
              onClick={() => setMenuOpen(false)}
              className="hover:text-primary transition-colors"
            >
              Services
            </Link>
            <button
              type="button"
              onClick={() => handleSectionLink('how-it-works')}
              className="text-left hover:text-primary transition-colors"
            >
              How it works
            </button>
          </div>

          <div className="pt-3 border-t border-border flex flex-col gap-3">
            {currentUser ? (
              <>
                <p className="text-sm text-muted">
                  Signed in as{' '}
                  <span className="font-semibold text-charcoal">
                    {currentUser.name}
                  </span>
                </p>
                {currentUser.accountType === 'CUSTOMER' && (
                  <Button
                    to="/dashboard"
                    variant="primary"
                    size="sm"
                    fullWidth
                    onClick={() => setMenuOpen(false)}
                  >
                    Dashboard
                  </Button>
                )}
                {currentUser.accountType === 'PROVIDER' && (
                  <Button
                    to="/provider/dashboard"
                    variant="primary"
                    size="sm"
                    fullWidth
                    onClick={() => setMenuOpen(false)}
                  >
                    Provider Dashboard
                  </Button>
                )}
                {currentUser.accountType === 'ADMIN' && (
                  <Button
                    to="/admin/dashboard"
                    variant="primary"
                    size="sm"
                    fullWidth
                    onClick={() => setMenuOpen(false)}
                  >
                    Admin Dashboard
                  </Button>
                )}
                <Button variant="secondary" size="sm" fullWidth onClick={handleLogout}>
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Button
                  to="/login"
                  variant="secondary"
                  size="sm"
                  fullWidth
                  onClick={() => setMenuOpen(false)}
                >
                  Login
                </Button>
                <Button
                  to="/register"
                  size="sm"
                  fullWidth
                  onClick={() => setMenuOpen(false)}
                >
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

export default Navbar
