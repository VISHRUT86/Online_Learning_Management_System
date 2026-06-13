// Simple in-memory cache middleware for public/read-heavy routes
// In production, replace with Redis using ioredis

const cache = new Map();
const CACHE_TTL_MS = 60 * 1000; // 1 minute default

// ─── SET CACHE ────────────────────────────────────────────────────────────────

const setCache = (key, data, ttl = CACHE_TTL_MS) => {
  cache.set(key, {
    data,
    expiresAt: Date.now() + ttl,
  });
};

// ─── GET CACHE ────────────────────────────────────────────────────────────────

const getCache = (key) => {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data;
};

// ─── CLEAR CACHE ─────────────────────────────────────────────────────────────

const clearCache = (pattern) => {
  if (!pattern) {
    cache.clear();
    return;
  }
  for (const key of cache.keys()) {
    if (key.includes(pattern)) cache.delete(key);
  }
};

// ─── CACHE MIDDLEWARE FACTORY ─────────────────────────────────────────────────

/**
 * @param {number} ttlMs - Cache duration in milliseconds
 * @param {function} keyFn - Custom key function (optional), receives req
 * @returns Express middleware
 *
 * Usage:
 *   router.get('/courses', cacheMiddleware(60000), getAllCourses)
 *   router.get('/analytics', cacheMiddleware(300000, r => 'analytics'), getAnalytics)
 */
const cacheMiddleware = (ttlMs = CACHE_TTL_MS, keyFn = null) => {
  return (req, res, next) => {
    // Don't cache authenticated/mutating requests
    if (req.method !== 'GET') return next();
    if (req.headers.authorization) return next(); // skip for authenticated users

    const key = keyFn ? keyFn(req) : `${req.originalUrl}`;
    const cached = getCache(key);

    if (cached) {
      return res.status(200).json({ ...cached, fromCache: true });
    }

    // Override res.json to intercept and cache the response
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode === 200 && body?.success) {
        setCache(key, body, ttlMs);
      }
      return originalJson(body);
    };

    next();
  };
};

module.exports = {
  cacheMiddleware,
  setCache,
  getCache,
  clearCache,
};