import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { authService } from '../services/authService'
import BrandLogo from '../components/BrandLogo'
import Button from '../components/Button'
import FormField from '../components/FormField'

const getDashboardPath = (accountType) => {
  switch (accountType) {
    case 'CUSTOMER':
      return '/dashboard'

    case 'PROVIDER':
      return '/provider/dashboard'

    case 'ADMIN':
      return '/admin/dashboard'

    default:
      return '/'
  }
}

function Login() {
  const location = useLocation()
  const navigate = useNavigate()
  const redirectTarget = location.state?.from || ''

  const [showResetNotice, setShowResetNotice] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    remember: false
  })
  const [errors, setErrors] = useState({})
  const [authError, setAuthError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loggedInUser, setLoggedInUser] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function loadCurrentUser() {
      const user = await authService.getCurrentUser()
      if (!cancelled) {
        setLoggedInUser(user)
      }
    }

    loadCurrentUser()

    return () => {
      cancelled = true
    }
  }, [])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (authError) {
      setAuthError('')
    }
  }

  const validateForm = () => {
    const newErrors = {}
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required'
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = 'Enter a valid email address'
    }

    if (!formData.password) {
      newErrors.password = 'Password is required'
    }

    return newErrors
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const validationErrors = validateForm()
    setErrors(validationErrors)
    setAuthError('')

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      const result = await authService.loginUser(formData)

      if (!result.ok) {
        setAuthError(result.error)
        return
      }

      setLoggedInUser(result.user)
      setFormData({ email: '', password: '', remember: false })

      const destination =
        redirectTarget || getDashboardPath(result.user.accountType)

      navigate(destination, { replace: true })
    } catch (error) {
      setAuthError(error?.message || 'Unable to log in. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLogout = async () => {
    await authService.logoutUser()
    setLoggedInUser(null)
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12 bg-off-white">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/login-background.png')"
        }}
      />
      <div className="absolute inset-0 bg-sage/60" />

      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-border shadow-sm p-6 sm:p-8">
        <BrandLogo />

        {loggedInUser ? (
          <div className="mt-8">
            <div className="rounded-xl bg-sage border border-primary/20 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                Signed in
              </p>
              <h1 className="text-2xl font-bold text-charcoal mt-2">
                Welcome back, {loggedInUser.name}
              </h1>
              <p className="text-sm text-muted mt-2">
                Signed in as{' '}
                <span className="font-medium text-charcoal">
                  {loggedInUser.accountType === 'PROVIDER'
                    ? 'Service Provider'
                    : loggedInUser.accountType === 'ADMIN'
                      ? 'Administrator'
                      : 'Customer'}
                </span>{' '}
                ({loggedInUser.email}).
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <Button
                to={getDashboardPath(loggedInUser.accountType)}
                variant="primary"
                fullWidth
              >
                Go to Dashboard
              </Button>
              <Button variant="secondary" fullWidth onClick={handleLogout}>
                Log out
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-8">
              <h1 className="text-3xl font-bold text-charcoal">
                Welcome back
              </h1>
              <p className="text-muted mt-2">
                Log in to continue to your account.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
              <FormField
                id="login-email"
                label="Email address"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete="email"
                error={errors.email}
              />

              <div>
                <FormField
                  id="login-password"
                  label="Password"
                  labelRight={
                    <button
                      type="button"
                      onClick={() => setShowResetNotice((prev) => !prev)}
                      className="text-sm text-primary font-medium hover:underline"
                    >
                      Forgot password?
                    </button>
                  }
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  error={errors.password}
                  showPasswordToggle
                />

                {showResetNotice && (
                  <p className="mt-2 rounded-lg bg-sage border border-border px-3 py-2 text-xs text-muted">
                    Password reset will be available once backend email services are connected.
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="remember"
                  name="remember"
                  checked={formData.remember}
                  onChange={handleChange}
                  className="accent-primary"
                />
                <label htmlFor="remember" className="text-sm text-muted">
                  Remember me
                </label>
              </div>

              <Button
                type="submit"
                variant="primary"
                fullWidth
                disabled={isSubmitting}
                className="disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Logging in...' : 'Log In'}
              </Button>
            </form>

            <p className="text-center text-sm text-muted mt-7">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="text-primary font-semibold hover:underline"
              >
                Sign up
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  )
}

export default Login
