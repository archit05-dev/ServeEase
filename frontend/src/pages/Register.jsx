import { useState } from 'react'
import { Link } from 'react-router-dom'
import { authService } from '../services/authService'
import BrandLogo from '../components/BrandLogo'
import Button from '../components/Button'
import FormField from '../components/FormField'

function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    accountType: 'CUSTOMER',
    password: '',
    confirmPassword: '',
    termsAccepted: false
  })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [registeredUser, setRegisteredUser] = useState(null)

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target

    setFormData((prevData) => ({
      ...prevData,
      [name]: type === 'checkbox' ? checked : value
    }))

    if (errors[name]) {
      setErrors((prevErrors) => ({
        ...prevErrors,
        [name]: ''
      }))
    }
    if (submitError) {
      setSubmitError('')
    }
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Full name is required'
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Enter a valid full name'
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = 'Enter a valid email address'
    }

    const phone = formData.phone.replace(/[\s-]/g, '')
    const phoneRegex = /^(?:\+91|91)?[6-9]\d{9}$/
    if (!phone) {
      newErrors.phone = 'Phone number is required'
    } else if (!phoneRegex.test(phone)) {
      newErrors.phone = 'Enter a valid 10-digit Indian phone number'
    }

    if (!formData.password) {
      newErrors.password = 'Password is required'
    } else if (
      formData.password.length < 8 ||
      !/[A-Z]/.test(formData.password) ||
      !/[a-z]/.test(formData.password) ||
      !/[0-9]/.test(formData.password) ||
      !/[^A-Za-z0-9]/.test(formData.password)
    ) {
      newErrors.password =
        'Password must contain at least 8 characters, uppercase, lowercase, number and special character'
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password'
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    if (!formData.termsAccepted) {
      newErrors.termsAccepted = 'You must accept the terms'
    }

    return newErrors
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const validationErrors = validateForm()
    setErrors(validationErrors)
    setSubmitError('')

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      const result = await authService.registerUser({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        accountType: formData.accountType,
        password: formData.password
      })

      if (!result.ok) {
        setSubmitError(result.error)
        return
      }

      setRegisteredUser(result.user)
      setFormData({
        name: '',
        email: '',
        phone: '',
        accountType: 'CUSTOMER',
        password: '',
        confirmPassword: '',
        termsAccepted: false
      })
    } catch (error) {
      setSubmitError(
        error?.message || 'Unable to create your account. Please try again.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12 bg-off-white">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/register-background.png')"
        }}
      />
      <div className="absolute inset-0 bg-sage/60" />

      <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-border shadow-sm p-6 sm:p-8">
        <BrandLogo />

        {registeredUser ? (
          <div className="mt-7">
            <div className="rounded-xl bg-sage border border-primary/20 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                Account created
              </p>
              <h1 className="text-2xl font-bold text-charcoal mt-2">
                Welcome, {registeredUser.name}
              </h1>
              <p className="text-sm text-muted mt-2">
                Registered as a{' '}
                <span className="font-medium text-charcoal">
                  {registeredUser.accountType === 'PROVIDER'
                    ? 'Service Provider'
                    : 'Customer'}
                </span>{' '}
                with {registeredUser.email}.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <Button to="/login" variant="primary" fullWidth>
                Continue to Login
              </Button>
              <Button to="/" variant="secondary" fullWidth>
                Back to Home
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-7">
              <h1 className="text-3xl font-bold text-charcoal">
                Create your account
              </h1>
              <p className="text-muted mt-2">
                Join ServeEase and get started.
              </p>
            </div>

            {submitError && (
              <div
                role="alert"
                className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
              <FormField
                id="register-name"
                label="Full name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                autoComplete="name"
                error={errors.name}
              />

              <FormField
                id="register-email"
                label="Email address"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete="email"
                error={errors.email}
              />

              <FormField
                id="register-phone"
                label="Phone number"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                placeholder="e.g. 9876543210"
                autoComplete="tel"
                error={errors.phone}
              />

              {/* Account Type Selector */}
              <div>
                <label className="block text-sm font-medium text-charcoal mb-2">
                  I want to join as
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        accountType: 'CUSTOMER'
                      }))
                    }
                    className={`py-3 rounded-lg border text-sm font-medium transition-colors ${
                      formData.accountType === 'CUSTOMER'
                        ? 'border-primary bg-sage text-primary'
                        : 'border-border bg-white text-muted hover:border-primary'
                    }`}
                  >
                    Customer
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        accountType: 'PROVIDER'
                      }))
                    }
                    className={`py-3 rounded-lg border text-sm font-medium transition-colors ${
                      formData.accountType === 'PROVIDER'
                        ? 'border-primary bg-sage text-primary'
                        : 'border-border bg-white text-muted hover:border-primary'
                    }`}
                  >
                    Service Provider
                  </button>
                </div>
              </div>

              <FormField
                id="register-password"
                label="Password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create a password"
                autoComplete="new-password"
                error={errors.password}
                showPasswordToggle
              />

              <FormField
                id="register-confirm-password"
                label="Confirm password"
                name="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your password"
                autoComplete="new-password"
                error={errors.confirmPassword}
                showPasswordToggle
              />

              {/* Terms */}
              <div className="pt-1">
                <div className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    id="terms"
                    name="termsAccepted"
                    checked={formData.termsAccepted}
                    onChange={handleChange}
                    className="mt-1 accent-primary"
                  />
                  <label htmlFor="terms" className="text-sm text-muted">
                    I agree to the Terms of Service and Privacy Policy.
                  </label>
                </div>
                {errors.termsAccepted && (
                  <p className="text-red-500 text-sm mt-1.5" role="alert">
                    {errors.termsAccepted}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                fullWidth
                disabled={isSubmitting}
                className="disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Creating account...' : 'Create Account'}
              </Button>
            </form>

            <p className="text-center text-sm text-muted mt-7">
              Already have an account?{' '}
              <Link
                to="/login"
                className="text-primary font-semibold hover:underline"
              >
                Log in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  )
}

export default Register
