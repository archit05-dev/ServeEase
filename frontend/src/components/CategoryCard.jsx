import { Link } from 'react-router-dom'

function CategoryCard({ name, image, description, to, onExplore }) {
  return (
    <div className="bg-white border border-border rounded-xl overflow-hidden hover:border-primary/30 transition-colors flex flex-col">
      <img
        src={image}
        alt={name}
        className="w-full h-44 object-cover object-[center_25%]"
      />

      <div className="p-6 flex flex-col flex-1">
        <h3 className="text-lg font-semibold text-charcoal">{name}</h3>

        <p className="text-muted text-sm mt-2 leading-relaxed flex-1">
          {description}
        </p>

        {to ? (
          <Link
            to={to}
            className="text-primary text-sm font-semibold mt-5 self-start hover:text-primary-dark transition-colors"
          >
            Explore →
          </Link>
        ) : (
          <button
            type="button"
            onClick={onExplore}
            className="text-primary text-sm font-semibold mt-5 self-start hover:text-primary-dark transition-colors"
          >
            Explore →
          </button>
        )}
      </div>
    </div>
  )
}

export default CategoryCard
