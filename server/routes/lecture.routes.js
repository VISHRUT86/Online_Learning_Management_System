const express = require('express');
const router = express.Router();

const {
  getLectures,
  getLectureById,
  createLecture,
  updateLecture,
  deleteLecture,
  reorderLectures,
  addResource,
} = require('../controllers/lecture.controller');

const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { handleUploadError, uploadVideo } = require('../middleware/upload.middleware');
const { uploadLimiter } = require('../middleware/rateLimit.middleware');

const {
  validateCreateLecture,
  validateMongoId,
  handleValidationErrors,
} = require('../middleware/validate.middleware');

// ─── COURSE-SCOPED LECTURE ROUTES ─────────────────────────────────────────────

// Get all lectures for a course (enrolled students / instructor / admin)
router.get(
  '/course/:courseId',
  protect,
  validateMongoId('courseId'),
  handleValidationErrors,
  getLectures
);

// Add a new lecture with video upload
router.post(
  '/course/:courseId',
  protect,
  authorize('instructor', 'admin'),
  uploadLimiter,
  validateMongoId('courseId'),
  handleValidationErrors,
  handleUploadError(uploadVideo),
  validateCreateLecture,
  handleValidationErrors,
  createLecture
);

// Reorder lectures in bulk
router.put(
  '/reorder/:courseId',
  protect,
  authorize('instructor', 'admin'),
  validateMongoId('courseId'),
  handleValidationErrors,
  reorderLectures
);

// ─── SINGLE LECTURE ROUTES ────────────────────────────────────────────────────

// Get single lecture by ID
router.get(
  '/:id',
  protect,
  validateMongoId('id'),
  handleValidationErrors,
  getLectureById
);

// Update lecture metadata
router.put(
  '/:id',
  protect,
  authorize('instructor', 'admin'),
  validateMongoId('id'),
  handleValidationErrors,
  updateLecture
);

// Delete lecture + Cloudinary video
router.delete(
  '/:id',
  protect,
  authorize('instructor', 'admin'),
  validateMongoId('id'),
  handleValidationErrors,
  deleteLecture
);

// Add downloadable resource to lecture
router.post(
  '/:id/resources',
  protect,
  authorize('instructor', 'admin'),
  validateMongoId('id'),
  handleValidationErrors,
  addResource
);

module.exports = router;