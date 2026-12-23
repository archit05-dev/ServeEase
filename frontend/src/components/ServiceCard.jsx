import { Link } from 'react-router-dom'

function ServiceCard({ service }) {
  return (
    <article className="bg-white border border-border rounded-xl overflow-hidden hover:border-primary/40 transition-colors flex flex-col">
      <div className="relative h-44 overflow-hidden bg-sage">
        <img
          src={service.image}
          alt={service.name}
          className="w-full h-full object-cover object-[center_25%]"
        />
        <span className="absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded-full bg-white/95 border border-border text-xs font-medium text-charcoal">
          {service.category}
        </span>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-charcoal leading-snug">
            {service.name}
          </h2>
          <p className="text-sm text-primary font-medium mt-1">
            {service.providerName}
          </p>

          <p className="text-sm text-muted mt-3 line-clamp-2 leading-relaxed">
            {service.shortDescription}
          </p>
        </div>

        <div className="mt-5 pt-4 border-t border-border space-y-3">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>{service.duration}</span>
            <span>{service.location}</span>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-lg font-bold text-charcoal">
              ₹{service.price.toLocaleString('en-IN')}
            </p>
            <Link
              to={`/services/${service.id}`}
              className="text-sm font-semibold text-primary hover:text-primary-dark transition-colors"
            >
              View details →
            </Link>
          </div>
        </div>
      </div>
    </article>
  )
}

export default ServiceCard
