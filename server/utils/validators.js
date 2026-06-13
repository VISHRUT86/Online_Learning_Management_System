const mongoose = require('mongoose');

// ─── CHECK VALID MONGODB OBJECT ID ────────────────────────────────────────────

exports.isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

// ─── EMAIL VALIDATOR ──────────────────────────────────────────────────────────

exports.isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(String(email).toLowerCase());
};

// ─── PASSWORD STRENGTH CHECKER ────────────────────────────────────────────────

/**
 * Returns { valid: boolean, message: string }
 * Rules: min 6 chars, at least one number
 */
exports.validatePasswordStrength = (password) => {
  if (!password || typeof password !== 'string') {
    return { valid: false, message: 'Password is required' };
  }
  if (password.length < 6) {
    return { valid: false, message: 'Password must be at least 6 characters' };
  }
  if (!/\d/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }
  return { valid: true, message: 'Password is valid' };
};

// ─── URL VALIDATOR ────────────────────────────────────────────────────────────

exports.isValidUrl = (url) => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

// ─── PHONE NUMBER VALIDATOR (Indian format) ───────────────────────────────────

exports.isValidIndianPhone = (phone) => {
  const phoneRegex = /^(\+91|91)?[6-9]\d{9}$/;
  return phoneRegex.test(String(phone).replace(/\s/g, ''));
};

// ─── SANITIZE STRING ─────────────────────────────────────────────────────────

exports.sanitizeString = (str) => {
  if (typeof str !== 'string') return str;
  return str
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#x27;')
    .trim();
};

// ─── CHECK ALLOWED FILE TYPES ─────────────────────────────────────────────────

exports.isAllowedImageType = (mimetype) => {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  return allowed.includes(mimetype);
};

exports.isAllowedVideoType = (mimetype) => {
  const allowed = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'];
  return allowed.includes(mimetype);
};

// ─── PAGINATION PARSER ────────────────────────────────────────────────────────

/**
 * Safely parses page and limit from req.query
 * @returns {{ page: number, limit: number, skip: number }}
 */
exports.parsePagination = (query) => {
  const page  = Math.max(1, parseInt(query.page,  10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 12));
  const skip  = (page - 1) * limit;
  return { page, limit, skip };
};

// ─── SLUG GENERATOR ───────────────────────────────────────────────────────────

exports.generateSlug = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

// ─── DURATION FORMATTER ───────────────────────────────────────────────────────

/**
 * Converts seconds to human-readable duration
 * e.g. 3725 → "1h 2m 5s"
 */
exports.formatDuration = (totalSeconds) => {
  if (!totalSeconds || totalSeconds <= 0) return '0m';
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  const parts = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  if (s > 0 && h === 0) parts.push(`${s}s`); // skip seconds if hours are shown
  return parts.join(' ') || '0m';
};

// ─── PERCENTAGE CALCULATOR ────────────────────────────────────────────────────

exports.calcPercentage = (part, total) => {
  if (!total || total === 0) return 0;
  return Math.round((part / total) * 100);
};

// ─── CURRENCY FORMATTER (INR) ─────────────────────────────────────────────────

exports.formatCurrency = (amount, currency = 'INR') => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
};