const express = require('express');
const router = express.Router();

const {
  getAllUsers,
  getUserById,
  updateUserRole,
  toggleUserStatus,
  deleteUser,
  getAllCoursesAdmin,
  approveCourse,
  rejectCourse,
  adminDeleteCourse,
  getAnalytics,
  getRevenueAnalytics,
} = require('../controllers/admin.controller');

const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { cacheMiddleware } = require('../middleware/cache.middleware');

const {
  validateMongoId,
  validateUpdateRole,
  validateRejectCourse,
  validatePagination,
  handleValidationErrors,
} = require('../middleware/validate.middleware');

// ─── ALL ADMIN ROUTES REQUIRE: logged in + admin role ─────────────────────────
router.use(protect, authorize('admin'));

// ─── ANALYTICS ───────────────────────────────────────────────────────────────

// Full dashboard analytics
router.get(
  '/analytics',
  cacheMiddleware(2 * 60 * 1000), // cache 2 minutes
  getAnalytics
);

// Revenue-specific analytics
router.get(
  '/analytics/revenue',
  cacheMiddleware(2 * 60 * 1000),
  getRevenueAnalytics
);

// ─── USER MANAGEMENT ─────────────────────────────────────────────────────────

// Get all users (paginated, filterable)
router.get(
  '/users',
  validatePagination,
  handleValidationErrors,
  getAllUsers
);

// Get single user with stats
router.get(
  '/users/:id',
  validateMongoId('id'),
  handleValidationErrors,
  getUserById
);

// Update user's role
router.put(
  '/users/:id/role',
  validateUpdateRole,
  handleValidationErrors,
  updateUserRole
);

// Enable / disable a user account
router.put(
  '/users/:id/toggle-status',
  validateMongoId('id'),
  handleValidationErrors,
  toggleUserStatus
);

// Permanently delete a user and all their data
router.delete(
  '/users/:id',
  validateMongoId('id'),
  handleValidationErrors,
  deleteUser
);

// ─── COURSE MANAGEMENT ───────────────────────────────────────────────────────

// Get all courses (any status)
router.get(
  '/courses',
  validatePagination,
  handleValidationErrors,
  getAllCoursesAdmin
);

// Approve a pending course → published
router.put(
  '/courses/:id/approve',
  validateMongoId('id'),
  handleValidationErrors,
  approveCourse
);

// Reject a course with optional reason
router.put(
  '/courses/:id/reject',
  validateRejectCourse,
  handleValidationErrors,
  rejectCourse
);

// Force-delete any course
router.delete(
  '/courses/:id',
  validateMongoId('id'),
  handleValidationErrors,
  adminDeleteCourse
);

module.exports = router;