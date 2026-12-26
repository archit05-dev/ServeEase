import Button from '../components/Button'

function NotFound() {
  return (
    <div className="min-h-screen bg-off-white flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-white border border-border rounded-2xl p-6 sm:p-8 text-center shadow-sm">
        <p className="text-primary text-sm font-semibold uppercase tracking-wide">
          404
        </p>
        <h1 className="text-2xl font-bold text-charcoal mt-2">
          Page not found
        </h1>
        <p className="text-sm text-muted mt-2">
          The page you are looking for does not exist or hasn&apos;t been added yet.
        </p>
        <Button to="/" variant="primary" size="sm" className="mt-6">
          Back to Home
        </Button>
      </div>
    </div>
  )
}

export default NotFound
