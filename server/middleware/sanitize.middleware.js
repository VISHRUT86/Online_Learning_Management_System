const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');

// ─── MONGO INJECTION SANITIZER ────────────────────────────────────────────────
// Strips keys containing $ or . from req.body, req.params, req.query

exports.sanitizeMongo = mongoSanitize({
  replaceWith: '_',
  onSanitize: ({ req, key }) => {
    console.warn(`Mongo injection attempt blocked on key: ${key} from IP: ${req.ip}`);
  },
});

// ─── XSS SANITIZER ───────────────────────────────────────────────────────────
// Sanitizes user input to prevent Cross-Site Scripting (XSS)

exports.sanitizeXss = xss();

// ─── HTTP PARAMETER POLLUTION PREVENTION ─────────────────────────────────────
// Prevents duplicate query params (e.g., ?role=admin&role=student)

exports.preventHpp = hpp({
  whitelist: ['sort', 'page', 'limit', 'category', 'tags'], // allow arrays for these
});

// ─── MANUAL INPUT SANITIZER (inline helper) ───────────────────────────────────
// Used inside controllers for targeted field sanitisation

exports.sanitizeString = (str) => {
  if (typeof str !== 'string') return str;
  return str
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .trim();
};

exports.sanitizeObject = (obj) => {
  if (typeof obj !== 'object' || obj === null) return obj;
  const sanitized = {};
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (typeof val === 'string') {
      sanitized[key] = exports.sanitizeString(val);
    } else if (typeof val === 'object') {
      sanitized[key] = exports.sanitizeObject(val);
    } else {
      sanitized[key] = val;
    }
  }
  return sanitized;
};