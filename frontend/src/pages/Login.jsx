
import { useState } from 'react'
import { Link } from 'react-router-dom'

function Login() {
  // Controls whether the password is visible or hidden
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12">

      {/* Background Image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/login-background.png')"
        }}
      />

      {/* Soft Overlay */}
      <div className="absolute inset-0 bg-[#F1F5F1]/50" />

      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-border shadow-sm p-8">

        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-primary">
          ServeEase<span className="text-charcoal">.</span>
        </Link>

        {/* Heading */}
        <div className="mt-8">
          <h1 className="text-3xl font-bold text-charcoal">
            Welcome back
          </h1>

          <p className="text-muted mt-2">
            Log in to continue to your account.
          </p>
        </div>

        {/* Login Form */}
        <form className="mt-8 space-y-5">

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">
              Email address
            </label>

            <input
              type="email"
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-lg border border-border outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-charcoal">
                Password
              </label>

              <button
                type="button"
                className="text-sm text-primary font-medium hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                className="w-full px-4 py-3 pr-20 rounded-lg border border-border outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted hover:text-primary"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {/* Remember Me */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="remember"
              className="accent-primary"
            />

            <label htmlFor="remember" className="text-sm text-muted">
              Remember me
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full bg-primary text-white py-3 rounded-lg font-medium hover:bg-primary-dark transition-colors"
          >
            Log In
          </button>

        </form>

        {/* Signup Link */}
        <p className="text-center text-sm text-muted mt-8">
          Don't have an account?{' '}
          <Link to="/register" className="text-primary font-semibold hover:underline">
            Sign up
          </Link>
        </p>

      </div>

    </div>
  )
}

export default Login
