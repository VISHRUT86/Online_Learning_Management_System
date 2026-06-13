import { Link } from 'react-router-dom'
import { Star, Users, Clock, BookOpen } from 'lucide-react'

export default function CourseCard({ course }) {
  const {
    _id, title, thumbnail, instructor,
    price, rating, ratingCount, enrollmentCount,
    totalDuration, category, status,
  } = course

  const formatDuration = (mins) => {
    if (!mins) return '0m'
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }

  return (
    <Link to={`/courses/${_id}`} className="group block">
      <div className="card hover:shadow-md transition-all duration-200 overflow-hidden">
        {/* Thumbnail */}
        <div className="aspect-video bg-gray-100 overflow-hidden">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt={title}
              className="w-full h-full object-cover group-hover:scale-105
                         transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-primary-50">
              <BookOpen size={40} className="text-primary-300" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4">
          {/* Category */}
          <span className="badge-purple text-xs mb-2 inline-block">{category}</span>

          {/* Title */}
          <h3 className="font-semibold text-gray-900 text-sm leading-snug mb-2
                         line-clamp-2 group-hover:text-primary-600 transition-colors">
            {title}
          </h3>

          {/* Instructor */}
          <p className="text-xs text-gray-500 mb-3 truncate">
            by {instructor?.name || 'Unknown'}
          </p>

          {/* Stats */}
          <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
            {rating > 0 && (
              <span className="flex items-center gap-1">
                <Star size={12} className="text-yellow-400 fill-yellow-400" />
                <span className="font-medium text-gray-700">{rating}</span>
                <span>({ratingCount})</span>
              </span>
            )}
            <span className="flex items-center gap-1">
              <Users size={12} />
              {enrollmentCount}
            </span>
            {totalDuration > 0 && (
              <span className="flex items-center gap-1">
                <Clock size={12} />
                {formatDuration(totalDuration)}
              </span>
            )}
          </div>

          {/* Price */}
          <div className="flex items-center justify-between">
            <span className="font-bold text-gray-900 text-base">
              {price === 0 ? (
                <span className="text-green-600">Free</span>
              ) : (
                `₹${price}`
              )}
            </span>
            {status === 'published' && (
              <span className="badge-success text-xs">Published</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}