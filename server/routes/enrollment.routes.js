const express = require('express');
const router = express.Router();

const {
  enrollCourse,
  getMyEnrollments,
  checkEnrollment,
  getCourseStudents,
  unenroll,
  createPaymentOrder,
} = require('../controllers/enrollment.controller');

const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { paymentLimiter } = require('../middleware/rateLimit.middleware');

const {
  validateEnroll,
  validateMongoId,
  validatePagination,
  handleValidationErrors,
} = require('../middleware/validate.middleware');

// ─── STUDENT ENROLLMENT ───────────────────────────────────────────────────────

// Create Razorpay payment order (for paid courses)
router.post(
  '/create-order',
  protect,
  authorize('student'),
  paymentLimiter,
  createPaymentOrder
);

// Enroll in a course (free or after Razorpay payment verification)
router.post(
  '/enroll',
  protect,
  authorize('student'),
  validateEnroll,
  handleValidationErrors,
  enrollCourse
);

// Get all enrolled courses for logged-in student
router.get(
  '/my',
  protect,
  authorize('student'),
  validatePagination,
  handleValidationErrors,
  getMyEnrollments
);

// Check if logged-in user is enrolled in a specific course
router.get(
  '/course/:courseId',
  protect,
  validateMongoId('courseId'),
  handleValidationErrors,
  checkEnrollment
);

// Unenroll from a course
router.delete(
  '/unenroll/:courseId',
  protect,
  authorize('student'),
  validateMongoId('courseId'),
  handleValidationErrors,
  unenroll
);

// ─── INSTRUCTOR ROUTES ────────────────────────────────────────────────────────

// Get all students enrolled in a course
router.get(
  '/students/:courseId',
  protect,
  authorize('instructor', 'admin'),
  validateMongoId('courseId'),
  handleValidationErrors,
  getCourseStudents
);

module.exports = router;