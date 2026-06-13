import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchCourses, fetchCategories } from '../../features/course/courseSlice'
import CourseCard from '../../components/CourseCard'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import { Search, Filter, ChevronDown, X } from 'lucide-react'

const SORT_OPTIONS = [
  { value: '-createdAt',       label: 'Newest First' },
  { value: '-enrollmentCount', label: 'Most Popular' },
  { value: '-rating',          label: 'Highest Rated' },
  { value: 'price',            label: 'Price: Low to High' },
  { value: '-price',           label: 'Price: High to Low' },
]

export default function CourseCatalog() {
  const dispatch = useDispatch()
  const { courses, categories, total, pages, loading } = useSelector((s) => s.course)

  const [filters, setFilters] = useState({
    search: '', category: '', sort: '-createdAt',
    minPrice: '', maxPrice: '', page: 1,
  })
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => { dispatch(fetchCategories()) }, [dispatch])

  useEffect(() => {
    const params = {}
    if (filters.search)   params.search   = filters.search
    if (filters.category) params.category = filters.category
    if (filters.sort)     params.sort     = filters.sort
    if (filters.minPrice) params.minPrice = filters.minPrice
    if (filters.maxPrice) params.maxPrice = filters.maxPrice
    params.page  = filters.page
    params.limit = 9
    dispatch(fetchCourses(params))
  }, [filters, dispatch])

  const handleSearch = (e) => {
    e.preventDefault()
    setFilters((f) => ({ ...f, page: 1 }))
  }

  const clearFilters = () => {
    setFilters({
      search: '', category: '', sort: '-createdAt',
      minPrice: '', maxPrice: '', page: 1,
    })
  }

  const hasActiveFilters =
    filters.search || filters.category ||
    filters.minPrice || filters.maxPrice ||
    filters.sort !== '-createdAt'

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      {/* Header */}
      <div className="bg-white border-b border-gray-100 py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Browse Courses</h1>
          <p className="text-gray-500 text-sm">
            {total} courses available to explore
          </p>

          {/* Search */}
          <form onSubmit={handleSearch} className="mt-5 flex gap-3 max-w-2xl">
            <div className="flex-1 relative">
              <Search size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search courses..."
                className="input-field pl-9"
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
              />
            </div>
            <button type="submit" className="btn-primary px-5">Search</button>
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className="btn-secondary flex items-center gap-2"
            >
              <Filter size={15} />
              Filters
              {hasActiveFilters && (
                <span className="w-2 h-2 rounded-full bg-primary-600" />
              )}
            </button>
          </form>

          {/* Filters */}
          {showFilters && (
            <div className="mt-4 p-5 bg-gray-50 rounded-xl border border-gray-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Category */}
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">
                    Category
                  </label>
                  <select
                    className="input-field"
                    value={filters.category}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))
                    }
                  >
                    <option value="">All Categories</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                {/* Sort */}
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">
                    Sort By
                  </label>
                  <select
                    className="input-field"
                    value={filters.sort}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, sort: e.target.value, page: 1 }))
                    }
                  >
                    {SORT_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>

                {/* Price */}
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">
                    Min Price (₹)
                  </label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="0"
                    value={filters.minPrice}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, minPrice: e.target.value, page: 1 }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">
                    Max Price (₹)
                  </label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="9999"
                    value={filters.maxPrice}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, maxPrice: e.target.value, page: 1 }))
                    }
                  />
                </div>
              </div>

              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="mt-4 flex items-center gap-1.5 text-sm text-red-600
                             hover:text-red-700"
                >
                  <X size={14} /> Clear all filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Course Grid */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(9)].map((_, i) => (
              <div key={i} className="card overflow-hidden animate-pulse">
                <div className="aspect-video bg-gray-200" />
                <div className="p-4 space-y-3">
                  <div className="h-3 bg-gray-200 rounded w-1/3" />
                  <div className="h-4 bg-gray-200 rounded" />
                  <div className="h-3 bg-gray-200 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center
                            justify-center mx-auto mb-4">
              <Search size={28} className="text-gray-300" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No courses found</h3>
            <p className="text-gray-500 text-sm mb-4">
              Try adjusting your search or filters
            </p>
            <button onClick={clearFilters} className="btn-secondary">
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((course) => (
                <CourseCard key={course._id} course={course} />
              ))}
            </div>

            {/* Pagination */}
            {pages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-10">
                <button
                  onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                  disabled={filters.page === 1}
                  className="btn-secondary px-4 py-2 text-sm disabled:opacity-40"
                >
                  Previous
                </button>
                {[...Array(pages)].map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setFilters((f) => ({ ...f, page: i + 1 }))}
                    className={`w-9 h-9 rounded-lg text-sm font-medium transition-all ${
                      filters.page === i + 1
                        ? 'bg-primary-600 text-white'
                        : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                  disabled={filters.page === pages}
                  className="btn-secondary px-4 py-2 text-sm disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}