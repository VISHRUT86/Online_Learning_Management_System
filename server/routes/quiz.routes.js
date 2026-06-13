const express = require('express');
const router = express.Router();

const {
  createQuiz,
  getCourseQuizzes,
  getQuizById,
  submitAttempt,
  getMyAttempts,
  getCourseResults,
  updateQuiz,
  deleteQuiz,
} = require('../controllers/quiz.controller');

const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { quizAttemptLimiter } = require('../middleware/rateLimit.middleware');

const {
  validateCreateQuiz,
  validateSubmitAttempt,
  validateMongoId,
  handleValidationErrors,
} = require('../middleware/validate.middleware');

// ─── COURSE-SCOPED QUIZ ROUTES ────────────────────────────────────────────────

// Get all quizzes for a course
router.get(
  '/course/:courseId',
  protect,
  validateMongoId('courseId'),
  handleValidationErrors,
  getCourseQuizzes
);

// Create a quiz for a course (instructor only)
router.post(
  '/course/:courseId',
  protect,
  authorize('instructor', 'admin'),
  validateMongoId('courseId'),
  handleValidationErrors,
  validateCreateQuiz,
  handleValidationErrors,
  createQuiz
);

// Get all student results for a course (instructor view)
router.get(
  '/course/:courseId/results',
  protect,
  authorize('instructor', 'admin'),
  validateMongoId('courseId'),
  handleValidationErrors,
  getCourseResults
);

// ─── SINGLE QUIZ ROUTES ───────────────────────────────────────────────────────

// Get single quiz by ID
router.get(
  '/:quizId',
  protect,
  validateMongoId('quizId'),
  handleValidationErrors,
  getQuizById
);

// Update quiz (instructor)
router.put(
  '/:quizId',
  protect,
  authorize('instructor', 'admin'),
  validateMongoId('quizId'),
  handleValidationErrors,
  validateCreateQuiz,
  handleValidationErrors,
  updateQuiz
);

// Delete quiz and all attempts (instructor/admin)
router.delete(
  '/:quizId',
  protect,
  authorize('instructor', 'admin'),
  validateMongoId('quizId'),
  handleValidationErrors,
  deleteQuiz
);

// ─── ATTEMPT ROUTES ───────────────────────────────────────────────────────────

// Submit a quiz attempt (student)
router.post(
  '/:quizId/attempt',
  protect,
  authorize('student'),
  quizAttemptLimiter,
  validateMongoId('quizId'),
  handleValidationErrors,
  validateSubmitAttempt,
  handleValidationErrors,
  submitAttempt
);

// Get my quiz attempts
router.get(
  '/:quizId/attempts/me',
  protect,
  validateMongoId('quizId'),
  handleValidationErrors,
  getMyAttempts
);

module.exports = router;