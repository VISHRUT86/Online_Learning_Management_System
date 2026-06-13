const mongoose = require('mongoose');

// ─── ASYNC HANDLER WRAPPER ────────────────────────────────────────────────────
// Eliminates try/catch boilerplate in controllers

exports.asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// ─── 404 NOT FOUND HANDLER ────────────────────────────────────────────────────

exports.notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

// ─── GLOBAL ERROR HANDLER ─────────────────────────────────────────────────────

exports.globalErrorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error';
  let errors = null;

  // Log error details in development
  if (process.env.NODE_ENV === 'development') {
    console.error('─── Error ───────────────────────────────');
    console.error('Status  :', statusCode);
    console.error('Message :', message);
    console.error('Stack   :', err.stack);
    console.error('─────────────────────────────────────────');
  } else {
    // Minimal log in production
    if (statusCode >= 500) {
      console.error(`[${new Date().toISOString()}] 500 Error: ${message}`);
    }
  }

  // ── Mongoose Validation Error ──
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // ── Mongoose Duplicate Key Error ──
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    const value = err.keyValue?.[field];
    message = `Duplicate value: ${field} '${value}' already exists.`;
  }

  // ── Mongoose CastError (invalid ObjectId) ──
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: '${err.value}' is not a valid ID.`;
  }

  // ── JWT Errors (if they somehow slip past auth middleware) ──
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token. Please log in again.';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired. Please log in again.';
  }

  // ── Multer Errors ──
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'File size too large.';
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    statusCode = 400;
    message = `Unexpected file field: ${err.field}`;
  }

  // ── Cloudinary Errors ──
  if (err.http_code) {
    statusCode = err.http_code;
    message = `Cloudinary error: ${err.message}`;
  }

  const response = {
    success: false,
    message,
    ...(errors && { errors }),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  };

  res.status(statusCode).json(response);
};