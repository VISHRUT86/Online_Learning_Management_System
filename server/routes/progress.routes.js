const express = require('express');
const router = express.Router();

const {
  markLectureComplete,
  markLectureIncomplete,
  getCourseProgress,
  getMyProgress,
  getCourseProgressInstructor,
  resetProgress,
} = require('../controllers/progress.controller');

const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

const {
  validateMongoId,
  handleValidationErrors,
} = require('../middleware/validate.middleware');

// ─── STUDENT PROGRESS ROUTES ──────────────────────────────────────────────────

// Get progress across all enrolled courses
router.get('/my', protect, getMyProgress);

// Get progress for a specific course
router.get(
  '/course/:courseId',
  protect,
  validateMongoId('courseId'),
  handleValidationErrors,
  getCourseProgress
);

// Reset progress for a course
router.delete(
  '/course/:courseId/reset',
  protect,
  authorize('student'),
  validateMongoId('courseId'),
  handleValidationErrors,
  resetProgress
);

// ─── LECTURE COMPLETION ROUTES ────────────────────────────────────────────────

// Mark a lecture as complete
router.post(
  '/lecture/:lectureId/complete',
  protect,
  validateMongoId('lectureId'),
  handleValidationErrors,
  markLectureComplete
);

// Mark a lecture as incomplete (undo)
router.post(
  '/lecture/:lectureId/incomplete',
  protect,
  validateMongoId('lectureId'),
  handleValidationErrors,
  markLectureIncomplete
);

// ─── INSTRUCTOR ROUTES ────────────────────────────────────────────────────────

// Get all students' progress for a course (instructor view)
router.get(
  '/course/:courseId/instructor',
  protect,
  authorize('instructor', 'admin'),
  validateMongoId('courseId'),
  handleValidationErrors,
  getCourseProgressInstructor
);

module.exports = router;