const rateLimit = require("express-rate-limit");
const { ipKeyGenerator } = require("express-rate-limit");

// ─── GENERAL API RATE LIMITER ────────────────────────────────────────────────
exports.generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req),
  message: {
    success: false,
    message: "Too many requests from this IP. Please try again after 15 minutes.",
  },
});

// ─── AUTH ROUTE LIMITERS ─────────────────────────────────────────────────────

// Strict limiter for login (prevent brute force)
exports.loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => ipKeyGenerator(req),
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes.",
    code: "LOGIN_RATE_LIMITED",
  },
});

// Limiter for registration
exports.registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req),
  message: {
    success: false,
    message: "Too many accounts created from this IP. Please try again after an hour.",
  },
});

// Limiter for forgot password (prevent email spam)
exports.forgotPasswordLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req),
  message: {
    success: false,
    message: "Too many password reset requests. Please try again after an hour.",
  },
});

// Limiter for email verification resend
exports.resendVerificationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => ipKeyGenerator(req),
  message: {
    success: false,
    message: "Too many verification email requests. Please try again after an hour.",
  },
});

// ─── UPLOAD LIMITER ──────────────────────────────────────────────────────────
exports.uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) =>
    req.user?._id?.toString() || ipKeyGenerator(req),
  message: {
    success: false,
    message: "Upload limit reached. Please try again after an hour.",
  },
});

// ─── QUIZ ATTEMPT LIMITER ────────────────────────────────────────────────────
exports.quizAttemptLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) =>
    req.user?._id
      ? `${req.user._id.toString()}_${req.params.quizId}`
      : ipKeyGenerator(req),
  message: {
    success: false,
    message: "Too many quiz attempts. Please take a break and try again later.",
  },
});

// ─── PAYMENT LIMITER ─────────────────────────────────────────────────────────
exports.paymentLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) =>
    req.user?._id?.toString() || ipKeyGenerator(req),
  message: {
    success: false,
    message: "Too many payment requests. Please try again after an hour.",
  },
});