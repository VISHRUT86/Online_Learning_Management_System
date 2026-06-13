// @desc  Authorize by role(s) — must be used AFTER protect middleware
// @usage router.get('/admin', protect, authorize('admin'), handler)
//        router.post('/courses', protect, authorize('instructor', 'admin'), handler)
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authenticated. Please log in.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role '${req.user.role}' is not authorised to access this resource.`,
        requiredRoles: roles,
        yourRole: req.user.role,
      });
    }

    next();
  };
};

// @desc  Verify that the requesting user owns the resource OR is an admin
// @usage Used inside controller or as inline middleware
exports.ownerOrAdmin = (getOwnerId) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Not authenticated.' });
      }

      if (req.user.role === 'admin') return next();

      const ownerId = await getOwnerId(req);
      if (!ownerId) {
        return res.status(404).json({ success: false, message: 'Resource not found.' });
      }

      if (ownerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You do not own this resource.',
        });
      }

      next();
    } catch (err) {
      console.error('ownerOrAdmin middleware error:', err);
      res.status(500).json({ success: false, message: 'Server error during authorisation.' });
    }
  };
};

// @desc  Verify student is enrolled in a course
// @usage router.get('/lectures/:courseId', protect, requireEnrollment, getLectures)
exports.requireEnrollment = async (req, res, next) => {
  try {
    const Enrollment = require('../models/Enrollment');
    const Course = require('../models/Course');

    const courseId = req.params.courseId || req.body.courseId;
    if (!courseId) {
      return res.status(400).json({ success: false, message: 'Course ID is required.' });
    }

    // Instructors and admins bypass enrollment check
    if (req.user.role === 'admin') return next();

    const course = await Course.findById(courseId).select('instructor');
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.' });
    }

    if (course.instructor.toString() === req.user._id.toString()) return next();

    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: courseId,
      isActive: true,
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You must be enrolled in this course to access this content.',
        code: 'NOT_ENROLLED',
      });
    }

    req.enrollment = enrollment;
    next();
  } catch (err) {
    console.error('requireEnrollment error:', err);
    res.status(500).json({ success: false, message: 'Server error checking enrollment.' });
  }
};

// @desc  Verify the requesting user is the instructor of a course
// @usage router.post('/lectures', protect, requireCourseInstructor, createLecture)
exports.requireCourseInstructor = async (req, res, next) => {
  try {
    const Course = require('../models/Course');
    const courseId = req.params.courseId || req.body.courseId;

    if (!courseId) {
      return res.status(400).json({ success: false, message: 'Course ID required.' });
    }

    if (req.user.role === 'admin') return next();

    const course = await Course.findById(courseId).select('instructor');
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found.' });
    }

    if (course.instructor.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the course instructor can perform this action.',
      });
    }

    req.course = course;
    next();
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error checking instructor access.' });
  }
};