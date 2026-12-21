
import { useState } from 'react'
import { Link } from 'react-router-dom'


function Register() {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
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




  const handleChange = (e) => {
    const { name, value, type, checked } = e.target

    setFormData((prevData) => ({
      ...prevData,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const validateForm = () => {
    const newErrors = {}

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Full name is required'
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = 'Enter a valid email address'
    }

    // Phone validation
    const phone = formData.phone.replace(/[\s-]/g, '')
    const phoneRegex = /^(?:\+91|91)?[6-9]\d{9}$/

    if (!phone) {
      newErrors.phone = 'Phone number is required'
    } else if (!phoneRegex.test(phone)) {
      newErrors.phone = 'Enter a valid 10-digit Indian phone number'
    }

    // Password validation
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
        'Password must contain 8 characters, uppercase, lowercase, number and special character'
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password'
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    // Terms validation
    if (!formData.termsAccepted) {
      newErrors.termsAccepted = 'You must accept the terms'
    }

    return newErrors
  }
  const handleSubmit = (e) => {
    e.preventDefault()

    const validationErrors = validateForm()

    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    console.log('Registration data:', formData)
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12">

      {/* Background Image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/register-background.png')"
        }}
      />

      {/* Soft Overlay */}
      <div className="absolute inset-0 bg-[#F1F5F1]/50" />

      {/* Registration Card */}
      <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-border shadow-sm p-8">

        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-primary">
          ServeEase<span className="text-charcoal">.</span>
        </Link>

        {/* Heading */}
        <div className="mt-7">
          <h1 className="text-3xl font-bold text-charcoal">
            Create your account
          </h1>

          <p className="text-muted mt-2">
            Join ServeEase and get started.
          </p>
        </div>

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="mt-7 space-y-4">

          {/* Full Name */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">
              Full name
            </label>

            <input
              type="text"
              name="name"
                value={formData.name}
                onChange={handleChange}
              placeholder="Enter your full name"
              className="w-full px-4 py-3 rounded-lg border border-border outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
            {errors.name && (
              <p className="text-red-500 text-sm mt-1">
                {errors.name}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">
              Email address
            </label>

            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-lg border border-border outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
            {errors.email && (
              <p className="text-red-500 text-sm mt-1">
                {errors.email}
              </p>
            )}
          </div>

          {/* Phone */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">
              Phone number
            </label>

            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Enter your phone number"
              className="w-full px-4 py-3 rounded-lg border border-border outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
            {errors.phone && (
              <p className="text-red-500 text-sm mt-1">
                {errors.phone}
              </p>
            )}
          </div>


{/* Account Type */}
<div>
  <label className="block text-sm font-medium text-charcoal mb-2">
    I want to join as
  </label>

  <div className="grid grid-cols-2 gap-3">

    {/* Customer */}
    <button
      type="button"
      onClick={() => setFormData(prev => ({
        ...prev,
        accountType: 'CUSTOMER'
      }))}
      className={`py-3 rounded-lg border text-sm font-medium transition-colors ${
        formData.accountType === 'CUSTOMER'
          ? 'border-primary bg-[#EAF2ED] text-primary'
          : 'border-border text-muted hover:border-primary'
      }`}
    >
      Customer
    </button>

    {/* Service Provider */}
    <button
      type="button"
      onClick={() => setFormData(prev => ({
        ...prev,
        accountType: 'PROVIDER'
      }))}
      className={`py-3 rounded-lg border text-sm font-medium transition-colors ${
        formData.accountType === 'PROVIDER'
          ? 'border-primary bg-[#EAF2ED] text-primary'
          : 'border-border text-muted hover:border-primary'
      }`}
    >
      Service Provider
    </button>

  </div>
</div>


          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create a password"
                className="w-full px-4 py-3 pr-20 rounded-lg border border-border outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted hover:text-primary"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
              {errors.password && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.password}
                </p>
              )}
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">
              Confirm password
            </label>

            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your password"
                className="w-full px-4 py-3 pr-20 rounded-lg border border-border outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />

              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted hover:text-primary"
              >
                {showConfirmPassword ? 'Hide' : 'Show'}
              </button>
              {errors.confirmPassword && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.confirmPassword}
                </p>
              )}
            </div>
          </div>

          {/* Terms */}
          <div className="flex items-start gap-2 pt-1">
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
            {errors.termsAccepted && (
              <p className="text-red-500 text-sm mt-1">
                {errors.termsAccepted}
              </p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-dark transition-colors"
          >
            Create Account
          </button>

        </form>

        {/* Login Link */}
        <p className="text-center text-sm text-muted mt-7">
          Already have an account?{' '}
          <Link to="/login" className="text-primary font-semibold hover:underline">
            Log in
          </Link>
        </p>

      </div>

    </div>
  )
}

export default Register
