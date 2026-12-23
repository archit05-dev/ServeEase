import { useState } from 'react'

function FormField({
  id,
  label,
  labelRight = null,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
  showPasswordToggle = false
}) {
  const [passwordVisible, setPasswordVisible] = useState(false)
  const isPassword = type === 'password' && showPasswordToggle
  const inputType = isPassword ? (passwordVisible ? 'text' : 'password') : type

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label htmlFor={id} className="block text-sm font-medium text-charcoal">
          {label}
        </label>
        {labelRight}
      </div>

      <div className="relative">
        <input
          id={id}
          type={inputType}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          className={`w-full px-4 py-3 ${
            isPassword ? 'pr-20' : ''
          } rounded-lg border bg-white text-charcoal placeholder:text-muted/70 outline-none transition-colors focus:ring-2 focus:ring-primary/10 ${
            error
              ? 'border-red-400 focus:border-red-500'
              : 'border-border focus:border-primary'
          }`}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setPasswordVisible((prev) => !prev)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted hover:text-primary transition-colors"
          >
            {passwordVisible ? 'Hide' : 'Show'}
          </button>
        )}
      </div>

      {error && (
        <p className="text-red-500 text-sm mt-1.5" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default FormField
