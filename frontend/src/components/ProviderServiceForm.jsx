import { useState } from 'react'
import Button from './Button'

const CATEGORY_OPTIONS = [
  { code: 'PLUMBING', label: 'Plumbing' },
  { code: 'ELECTRICAL', label: 'Electrical' },
  { code: 'CLEANING', label: 'Cleaning' },
  { code: 'OTHER', label: 'Other' }
]

const LABEL_TO_CODE = {
  Plumbing: 'PLUMBING',
  Electrical: 'ELECTRICAL',
  Cleaning: 'CLEANING',
  Other: 'OTHER'
}

function getInitialState(initialService, isApproved) {
  if (!initialService) {
    return {
      name: '',
      category: 'PLUMBING',
      description: '',
      price: '',
      hours: '1',
      minutes: '0',
      isActive: Boolean(isApproved)
    }
  }

  const totalMinutes = Number(initialService.durationMinutes) || 0
  return {
    name: initialService.name || '',
    category: LABEL_TO_CODE[initialService.category] || 'OTHER',
    description: initialService.description || '',
    price: String(initialService.price ?? ''),
    hours: String(Math.floor(totalMinutes / 60)),
    minutes: String(totalMinutes % 60),
    isActive: isApproved ? Boolean(initialService.isActive) : false
  }
}

function ProviderServiceForm({
  initialService = null,
  isApproved,
  isSubmitting,
  serverError,
  onSubmit,
  onCancel
}) {
  const [formData, setFormData] = useState(() =>
    getInitialState(initialService, isApproved)
  )
  const [errors, setErrors] = useState({})

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const validate = () => {
    const nextErrors = {}

    if (!formData.name.trim()) {
      nextErrors.name = 'Service name is required'
    }

    if (!formData.description.trim()) {
      nextErrors.description = 'Description is required'
    }

    const priceNum = Number(formData.price)
    if (formData.price === '' || !Number.isFinite(priceNum) || priceNum <= 0) {
      nextErrors.price = 'Price must be greater than zero'
    }

    const hoursStr = String(formData.hours).trim()
    const minsStr = String(formData.minutes).trim()
    const hoursNum = Number(hoursStr)
    const minsNum = Number(minsStr)

    if (hoursStr === '' || !Number.isInteger(hoursNum) || hoursNum < 0) {
      nextErrors.hours = 'Enter a whole number (0 or greater)'
    }

    if (
      minsStr === '' ||
      !Number.isInteger(minsNum) ||
      minsNum < 0 ||
      minsNum > 59
    ) {
      nextErrors.minutes = 'Enter a whole number (0–59)'
    }

    if (!nextErrors.hours && !nextErrors.minutes && hoursNum * 60 + minsNum <= 0) {
      nextErrors.minutes = 'Total duration must be greater than zero'
    }

    return nextErrors
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const validationErrors = validate()
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    onSubmit({
      name: formData.name,
      category: formData.category,
      description: formData.description,
      price: Number(formData.price),
      hours: Number(formData.hours),
      minutes: Number(formData.minutes),
      isActive: isApproved ? formData.isActive : false
    })
  }

  const inputClass = (field) =>
    `w-full px-4 py-2.5 rounded-lg border bg-white text-charcoal placeholder:text-muted/70 outline-none focus:ring-2 focus:ring-primary/10 ${
      errors[field]
        ? 'border-red-400 focus:border-red-500'
        : 'border-border focus:border-primary'
    }`

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white border border-border rounded-2xl p-6 space-y-5"
    >
      <div className="flex items-center justify-between border-b border-border pb-4">
        <h2 className="text-lg font-semibold text-charcoal">
          {initialService ? 'Edit service' : 'Add a new service'}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="text-sm text-muted hover:text-charcoal"
        >
          Cancel
        </button>
      </div>

      {serverError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="svc-name"
            className="block text-sm font-medium text-charcoal mb-1.5"
          >
            Service name
          </label>
          <input
            id="svc-name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Bathroom Tap Repair"
            className={inputClass('name')}
          />
          {errors.name && (
            <p className="text-red-500 text-xs mt-1">{errors.name}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="svc-category"
            className="block text-sm font-medium text-charcoal mb-1.5"
          >
            Category
          </label>
          <select
            id="svc-category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            className={inputClass('category')}
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label} ({opt.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="svc-description"
          className="block text-sm font-medium text-charcoal mb-1.5"
        >
          Description
        </label>
        <textarea
          id="svc-description"
          name="description"
          rows={3}
          value={formData.description}
          onChange={handleChange}
          placeholder="Describe what is included in this service..."
          className={inputClass('description')}
        />
        {errors.description && (
          <p className="text-red-500 text-xs mt-1">{errors.description}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label
            htmlFor="svc-price"
            className="block text-sm font-medium text-charcoal mb-1.5"
          >
            Price (₹)
          </label>
          <input
            id="svc-price"
            name="price"
            type="number"
            min="1"
            step="1"
            value={formData.price}
            onChange={handleChange}
            placeholder="500"
            className={inputClass('price')}
          />
          {errors.price && (
            <p className="text-red-500 text-xs mt-1">{errors.price}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="svc-hours"
            className="block text-sm font-medium text-charcoal mb-1.5"
          >
            Duration (hours)
          </label>
          <input
            id="svc-hours"
            name="hours"
            type="number"
            min="0"
            step="1"
            value={formData.hours}
            onChange={handleChange}
            className={inputClass('hours')}
          />
          {errors.hours && (
            <p className="text-red-500 text-xs mt-1">{errors.hours}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="svc-minutes"
            className="block text-sm font-medium text-charcoal mb-1.5"
          >
            Duration (minutes)
          </label>
          <input
            id="svc-minutes"
            name="minutes"
            type="number"
            min="0"
            max="59"
            step="1"
            value={formData.minutes}
            onChange={handleChange}
            className={inputClass('minutes')}
          />
          {errors.minutes && (
            <p className="text-red-500 text-xs mt-1">{errors.minutes}</p>
          )}
        </div>
      </div>

      <div className="pt-1">
        <label className="inline-flex items-center gap-2.5 text-sm text-charcoal">
          <input
            type="checkbox"
            name="isActive"
            checked={isApproved ? formData.isActive : false}
            disabled={!isApproved}
            onChange={handleChange}
            className="accent-primary"
          />
          <span>Publish as active (visible to customers)</span>
        </label>
        {!isApproved && (
          <p className="text-xs text-amber-800 mt-1.5">
            Your account is pending approval. You can save services as drafts,
            but only approved providers can publish or activate them.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={isSubmitting}
          className="disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isSubmitting
            ? 'Saving...'
            : initialService
              ? 'Save Changes'
              : 'Add Service'}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

export default ProviderServiceForm
