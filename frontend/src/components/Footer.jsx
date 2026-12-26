import { Link } from 'react-router-dom'
import BrandLogo from './BrandLogo'

function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="bg-white border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-10">
          {/* Brand */}
          <div className="md:col-span-6 max-w-sm">
            <BrandLogo size="sm" />
            <p className="text-sm text-muted mt-3 leading-relaxed">
              Trusted local services, right at your doorstep. Simple booking for
              everyday home care and repairs.
            </p>
          </div>

          {/* Explore */}
          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li>
                <Link to="/" className="hover:text-primary transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/#services"
                  className="hover:text-primary transition-colors"
                >
                  Services
                </Link>
              </li>
              <li>
                <Link
                  to="/#how-it-works"
                  className="hover:text-primary transition-colors"
                >
                  How it works
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li>
                <Link
                  to="/login"
                  className="hover:text-primary transition-colors"
                >
                  Log in
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className="hover:text-primary transition-colors"
                >
                  Create account
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-border bg-off-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-muted">
          <p>© {year} ServeEase. All rights reserved.</p>
          <p>Local service booking made simple.</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
