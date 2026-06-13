const express = require('express');
const router = express.Router();

const {
  generateOrGetCertificate,
  getMyCertificates,
  verifyCertificate,
  getAllCertificates,
} = require('../controllers/certificate.controller');

const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { cacheMiddleware } = require('../middleware/cache.middleware');

const {
  validateMongoId,
  handleValidationErrors,
} = require('../middleware/validate.middleware');

// ─── PUBLIC ROUTES ────────────────────────────────────────────────────────────

// Verify a certificate by its unique certificate ID (public, shareable link)
router.get(
  '/verify/:certificateId',
  cacheMiddleware(5 * 60 * 1000), // cache 5 minutes
  verifyCertificate
);

// ─── STUDENT ROUTES ───────────────────────────────────────────────────────────

// Get all my earned certificates
router.get('/my', protect, getMyCertificates);

// Generate or retrieve certificate for a completed course
router.get(
  '/course/:courseId/generate',
  protect,
  validateMongoId('courseId'),
  handleValidationErrors,
  generateOrGetCertificate
);

// ─── ADMIN ROUTES ─────────────────────────────────────────────────────────────

// Get all certificates issued on the platform
router.get(
  '/admin/all',
  protect,
  authorize('admin'),
  getAllCertificates
);

module.exports = router;