const { body, param, query, validationResult } = require('express-validator');

// ─── VALIDATION RESULT HANDLER ────────────────────────────────────────────────

exports.handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(e => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// ─── AUTH VALIDATORS ──────────────────────────────────────────────────────────

exports.validateRegister = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .matches(/\d/).withMessage('Password must contain at least one number'),

  body('role')
    .optional()
    .isIn(['student', 'instructor']).withMessage('Role must be either student or instructor'),
];

exports.validateLogin = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required'),
];

exports.validateForgotPassword = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),
];

exports.validateResetPassword = [
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .matches(/\d/).withMessage('Password must contain at least one number'),

  param('token')
    .notEmpty().withMessage('Reset token is required'),
];

exports.validateChangePassword = [
  body('currentPassword')
    .notEmpty().withMessage('Current password is required'),

  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
    .matches(/\d/).withMessage('New password must contain at least one number')
    .custom((value, { req }) => {
      if (value === req.body.currentPassword) {
        throw new Error('New password must be different from your current password');
      }
      return true;
    }),
];

// ─── COURSE VALIDATORS ────────────────────────────────────────────────────────

exports.validateCreateCourse = [
  body('title')
    .trim()
    .notEmpty().withMessage('Course title is required')
    .isLength({ min: 5, max: 150 }).withMessage('Title must be between 5 and 150 characters'),

  body('description')
    .trim()
    .notEmpty().withMessage('Course description is required')
    .isLength({ min: 20 }).withMessage('Description must be at least 20 characters'),

  body('category')
    .trim()
    .notEmpty().withMessage('Category is required'),

  body('price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Price must be a positive number or 0 for free'),

  body('tags')
    .optional(),
];

exports.validateUpdateCourse = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 150 }).withMessage('Title must be between 5 and 150 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ min: 20 }).withMessage('Description must be at least 20 characters'),

  body('price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Price must be a non-negative number'),

  param('id')
    .notEmpty().withMessage('Course ID is required')
    .isMongoId().withMessage('Invalid course ID format'),
];

// ─── LECTURE VALIDATORS ───────────────────────────────────────────────────────

exports.validateCreateLecture = [
  body('title')
    .trim()
    .notEmpty().withMessage('Lecture title is required')
    .isLength({ min: 3, max: 150 }).withMessage('Title must be between 3 and 150 characters'),

  body('order')
    .optional()
    .isInt({ min: 1 }).withMessage('Order must be a positive integer'),

  body('duration')
    .optional()
    .isFloat({ min: 0 }).withMessage('Duration must be a non-negative number'),

  body('isFreePreview')
    .optional()
    .isBoolean().withMessage('isFreePreview must be a boolean'),

  param('courseId')
    .notEmpty().withMessage('Course ID is required')
    .isMongoId().withMessage('Invalid course ID format'),
];

// ─── QUIZ VALIDATORS ──────────────────────────────────────────────────────────

exports.validateCreateQuiz = [
  body('title')
    .trim()
    .notEmpty().withMessage('Quiz title is required')
    .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),

  body('questions')
    .notEmpty().withMessage('Questions are required')
    .isArray({ min: 1 }).withMessage('At least one question is required'),

  body('questions.*.questionText')
    .trim()
    .notEmpty().withMessage('Question text is required for all questions'),

  body('questions.*.options')
    .isArray({ min: 2, max: 6 }).withMessage('Each question must have 2–6 options'),

  body('questions.*.options.*.text')
    .trim()
    .notEmpty().withMessage('Option text cannot be empty'),

  body('questions.*.marks')
    .optional()
    .isFloat({ min: 0.5 }).withMessage('Marks must be at least 0.5'),

  body('passingScore')
    .optional()
    .isFloat({ min: 1, max: 100 }).withMessage('Passing score must be between 1 and 100'),

  body('timeLimit')
    .optional()
    .isInt({ min: 0 }).withMessage('Time limit must be a non-negative integer (minutes)'),
];

exports.validateSubmitAttempt = [
  body('answers')
    .notEmpty().withMessage('Answers are required')
    .isArray().withMessage('Answers must be an array'),

  body('answers.*.questionId')
    .notEmpty().withMessage('Question ID is required for each answer')
    .isMongoId().withMessage('Invalid question ID format'),

  body('answers.*.selectedOption')
    .isInt({ min: -1 }).withMessage('Selected option must be a valid index'),

  param('quizId')
    .isMongoId().withMessage('Invalid quiz ID format'),
];

// ─── ENROLLMENT VALIDATORS ────────────────────────────────────────────────────

exports.validateEnroll = [
  body('courseId')
    .notEmpty().withMessage('Course ID is required')
    .isMongoId().withMessage('Invalid course ID format'),

  body('paymentId')
    .optional()
    .isString().withMessage('Payment ID must be a string'),
];

// ─── MONGO ID PARAM VALIDATOR ─────────────────────────────────────────────────

exports.validateMongoId = (paramName = 'id') => [
  param(paramName)
    .notEmpty().withMessage(`${paramName} is required`)
    .isMongoId().withMessage(`Invalid ${paramName} format`),
];

// ─── PAGINATION QUERY VALIDATOR ───────────────────────────────────────────────

exports.validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
];

// ─── ADMIN VALIDATORS ─────────────────────────────────────────────────────────

exports.validateUpdateRole = [
  param('id')
    .isMongoId().withMessage('Invalid user ID format'),

  body('role')
    .notEmpty().withMessage('Role is required')
    .isIn(['student', 'instructor', 'admin']).withMessage('Role must be student, instructor, or admin'),
];

exports.validateRejectCourse = [
  param('id')
    .isMongoId().withMessage('Invalid course ID format'),

  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Rejection reason must be under 500 characters'),
];