import { Link } from 'react-router-dom'

function BrandLogo({ size = 'default', className = '', onClick }) {
  const sizeClasses = size === 'sm' ? 'text-xl' : 'text-2xl'

  return (
    <Link
      to="/"
      onClick={onClick}
      className={`inline-block font-bold tracking-tight text-primary ${sizeClasses} ${className}`}
    >
      ServeEase<span className="text-charcoal">.</span>
    </Link>
  )
}

export default BrandLogo
