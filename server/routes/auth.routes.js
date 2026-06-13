const express = require('express');
const router = express.Router();

const {
  register,
  verifyEmail,
  login,
  logout,
  refreshToken,
  getMe,
  forgotPassword,
  resetPassword,
  updateProfile,
  changePassword,
} = require('../controllers/auth.controller');

const { protect } = require('../middleware/auth.middleware');
const { handleUploadError, uploadAvatar } = require('../middleware/upload.middleware');

const {
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateResetPassword,
  validateChangePassword,
  handleValidationErrors,
} = require('../middleware/validate.middleware');

const {
  loginLimiter,
  registerLimiter,
  forgotPasswordLimiter,
} = require('../middleware/rateLimit.middleware');

// ─── PUBLIC ROUTES ────────────────────────────────────────────────────────────

// Register new user
router.post(
  '/register',
  registerLimiter,
  validateRegister,
  handleValidationErrors,
  register
);

// Verify email address
router.get('/verify-email/:token', verifyEmail);

// Login
router.post(
  '/login',
  loginLimiter,
  validateLogin,
  handleValidationErrors,
  login
);

// Logout
router.post('/logout', logout);

// Refresh access token using httpOnly refresh token cookie
router.post('/refresh-token', refreshToken);

// Forgot password — send reset email
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validateForgotPassword,
  handleValidationErrors,
  forgotPassword
);

// Reset password using token from email
router.post(
  '/reset-password/:token',
  validateResetPassword,
  handleValidationErrors,
  resetPassword
);

// ─── PROTECTED ROUTES ─────────────────────────────────────────────────────────

// Get current logged-in user
router.get('/me', protect, getMe);

// Update profile name / avatar
router.put(
  '/update-profile',
  protect,
  handleUploadError(uploadAvatar),
  updateProfile
);

// Change password (requires current password)
router.put(
  '/change-password',
  protect,
  validateChangePassword,
  handleValidationErrors,
  changePassword
);

module.exports = router;