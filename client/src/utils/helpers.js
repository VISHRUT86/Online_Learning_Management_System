// ─── FORMAT DURATION ──────────────────────────────────────────────────────────

export const formatDuration = (totalSeconds) => {
  if (!totalSeconds || totalSeconds <= 0) return '0m'
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = Math.floor(totalSeconds % 60)
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

// ─── FORMAT MINUTES ───────────────────────────────────────────────────────────

export const formatMinutes = (minutes) => {
  if (!minutes) return '0m'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

// ─── FORMAT DATE ──────────────────────────────────────────────────────────────

export const formatDate = (dateString) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('en-IN', {
    year:  'numeric',
    month: 'long',
    day:   'numeric',
  })
}

export const formatDateShort = (dateString) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleDateString('en-IN', {
    year:  'numeric',
    month: 'short',
    day:   'numeric',
  })
}

// ─── FORMAT CURRENCY ──────────────────────────────────────────────────────────

export const formatPrice = (price) => {
  if (price === 0) return 'Free'
  return new Intl.NumberFormat('en-IN', {
    style:    'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price)
}

// ─── TRUNCATE TEXT ────────────────────────────────────────────────────────────

export const truncate = (text, maxLength = 100) => {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trim() + '...'
}

// ─── GET INITIALS ─────────────────────────────────────────────────────────────

export const getInitials = (name) => {
  if (!name) return '?'
  const parts = name.trim().split(' ')
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

// ─── CALCULATE COMPLETION PERCENTAGE ─────────────────────────────────────────

export const calcPercentage = (completed, total) => {
  if (!total || total === 0) return 0
  return Math.round((completed / total) * 100)
}

// ─── DEBOUNCE ─────────────────────────────────────────────────────────────────

export const debounce = (fn, delay = 300) => {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

// ─── FORMAT TIMER (mm:ss) ─────────────────────────────────────────────────────

export const formatTimer = (seconds) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = (seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

// ─── GET YOUTUBE EMBED URL ─────────────────────────────────────────────────────

export const getYoutubeEmbed = (url) => {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/)
  return match ? `https://www.youtube.com/embed/${match[1]}` : null
}

// ─── BUILD QUERY STRING ───────────────────────────────────────────────────────

export const buildQueryString = (params) => {
  const filtered = Object.entries(params)
    .filter(([, v]) => v !== '' && v !== null && v !== undefined)
  return new URLSearchParams(Object.fromEntries(filtered)).toString()
}

// ─── LOCAL STORAGE HELPERS ────────────────────────────────────────────────────

export const storage = {
  get:    (key) => {
    try { return JSON.parse(localStorage.getItem(key)) }
    catch { return null }
  },
  set:    (key, value) => localStorage.setItem(key, JSON.stringify(value)),
  remove: (key) => localStorage.removeItem(key),
  clear:  () => localStorage.clear(),
}

// ─── IS IMAGE URL ─────────────────────────────────────────────────────────────

export const isValidImageUrl = (url) => {
  if (!url) return false
  return /\.(jpg|jpeg|png|webp|gif|svg)(\?.*)?$/i.test(url)
}

// ─── GET COLOR FOR STATUS ─────────────────────────────────────────────────────

export const getStatusColor = (status) => {
  const map = {
    published: 'badge-success',
    pending:   'badge-warning',
    rejected:  'badge-danger',
    draft:     'badge-info',
  }
  return map[status] || 'badge-info'
}

// ─── GET ROLE BADGE ───────────────────────────────────────────────────────────

export const getRoleBadge = (role) => {
  const map = {
    student:    'badge-info',
    instructor: 'badge-purple',
    admin:      'badge-danger',
  }
  return map[role] || 'badge-info'
}