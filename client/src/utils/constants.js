export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

export const ROLES = {
  STUDENT:    'student',
  INSTRUCTOR: 'instructor',
  ADMIN:      'admin',
}

export const COURSE_STATUS = {
  DRAFT:     'draft',
  PENDING:   'pending',
  PUBLISHED: 'published',
  REJECTED:  'rejected',
}

export const CATEGORIES = [
  'Programming',
  'Design',
  'Business',
  'Marketing',
  'Photography',
  'Music',
  'Health',
  'Language',
  'Other',
]

export const SORT_OPTIONS = [
  { value: '-createdAt',       label: 'Newest First' },
  { value: '-enrollmentCount', label: 'Most Popular' },
  { value: '-rating',          label: 'Highest Rated' },
  { value: 'price',            label: 'Price: Low to High' },
  { value: '-price',           label: 'Price: High to Low' },
]

export const QUIZ_PASSING_SCORE = 60

export const MAX_FILE_SIZES = {
  VIDEO:    500 * 1024 * 1024, // 500 MB
  IMAGE:    5   * 1024 * 1024, // 5 MB
  DOCUMENT: 20  * 1024 * 1024, // 20 MB
  AVATAR:   2   * 1024 * 1024, // 2 MB
}

export const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

export const PAGINATION = {
  DEFAULT_LIMIT: 12,
  ADMIN_LIMIT:   10,
}

export const TOAST_DURATION = 4000

export const DATE_FORMAT_OPTIONS = {
  year:  'numeric',
  month: 'long',
  day:   'numeric',
}