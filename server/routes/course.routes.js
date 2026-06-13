const express = require('express');
const router = express.Router();

const {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  getMyCourses,
  getCategories,
  rateCourse,
} = require('../controllers/course.controller');

const { protect, optionalAuth } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { handleUploadError, uploadThumbnail } = require('../middleware/upload.middleware');
const { cacheMiddleware } = require('../middleware/cache.middleware');

const {
  validateCreateCourse,
  validateUpdateCourse,
  validateMongoId,
  validatePagination,
  handleValidationErrors,
} = require('../middleware/validate.middleware');

// ─── PUBLIC ROUTES ────────────────────────────────────────────────────────────

// Get all published courses (paginated, searchable, filterable)
router.get(
  '/',
  validatePagination,
  handleValidationErrors,
  cacheMiddleware(60 * 1000), // cache 1 minute for guests
  getAllCourses
);

// Get all distinct categories
router.get('/categories', cacheMiddleware(5 * 60 * 1000), getCategories);

// Get instructor's own courses — must come BEFORE /:id to avoid conflict
router.get(
  '/instructor/my',
  protect,
  authorize('instructor', 'admin'),
  getMyCourses
);

// Get single course by ID (optionalAuth to show enrollment status if logged in)
router.get(
  '/:id',
  validateMongoId('id'),
  handleValidationErrors,
  optionalAuth,
  getCourseById
);

// ─── PROTECTED — INSTRUCTOR / ADMIN ROUTES ────────────────────────────────────

// Create a new course
router.post(
  '/',
  protect,
  authorize('instructor', 'admin'),
  handleUploadError(uploadThumbnail),
  validateCreateCourse,
  handleValidationErrors,
  createCourse
);

// Update course
router.put(
  '/:id',
  protect,
  authorize('instructor', 'admin'),
  validateMongoId('id'),
  handleValidationErrors,
  handleUploadError(uploadThumbnail),
  validateUpdateCourse,
  handleValidationErrors,
  updateCourse
);

// Delete course
router.delete(
  '/:id',
  protect,
  authorize('instructor', 'admin'),
  validateMongoId('id'),
  handleValidationErrors,
  deleteCourse
);

// Rate a course (enrolled students only)
router.post(
  '/:id/rate',
  protect,
  authorize('student'),
  validateMongoId('id'),
  handleValidationErrors,
  rateCourse
);

module.exports = router;