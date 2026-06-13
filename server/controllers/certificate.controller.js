const Certificate = require('../models/Certificate');
const Progress = require('../models/Progress');
const Course = require('../models/Course');
const generateCertificate = require('../utils/generateCertificate');

// @desc    Generate and/or retrieve certificate for a course
// @route   GET /api/certificates/course/:courseId/generate
exports.generateOrGetCertificate = async (req, res) => {
  try {
    const courseId = req.params.courseId;

    // Check progress — must be 100% complete
    const progress = await Progress.findOne({ student: req.user._id, course: courseId });
    if (!progress || !progress.isCompleted)
      return res.status(400).json({ message: 'Complete the course to earn your certificate' });

    // Check if certificate already exists
    const existing = await Certificate.findOne({ student: req.user._id, course: courseId });
    if (existing) {
      return res.json({ success: true, certificate: existing, alreadyGenerated: true });
    }

    // Generate new certificate
    const cert = await generateCertificate(req.user._id, courseId);
    res.status(201).json({ success: true, certificate: cert, alreadyGenerated: false });
  } catch (err) {
    console.error('Certificate generation error:', err);
    res.status(500).json({ message: 'Server error generating certificate' });
  }
};

// @desc    Get all certificates for logged-in student
// @route   GET /api/certificates/my
exports.getMyCertificates = async (req, res) => {
  try {
    const certificates = await Certificate.find({ student: req.user._id })
      .populate('course', 'title thumbnail instructor category')
      .populate({ path: 'course', populate: { path: 'instructor', select: 'name' } })
      .sort('-issuedAt');

    res.json({ success: true, certificates });
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching certificates' });
  }
};

// @desc    Verify a certificate by its ID (public route)
// @route   GET /api/certificates/verify/:certificateId
exports.verifyCertificate = async (req, res) => {
  try {
    const cert = await Certificate.findOne({ certificateId: req.params.certificateId })
      .populate('student', 'name')
      .populate('course', 'title instructor')
      .populate({ path: 'course', populate: { path: 'instructor', select: 'name' } });

    if (!cert)
      return res.status(404).json({ success: false, message: 'Certificate not found or invalid ID' });

    res.json({
      success: true,
      valid: true,
      certificate: {
        certificateId: cert.certificateId,
        studentName: cert.student.name,
        courseTitle: cert.course.title,
        instructorName: cert.course.instructor.name,
        issuedAt: cert.issuedAt,
        certificateUrl: cert.certificateUrl,
      },
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error verifying certificate' });
  }
};

// @desc    Get all certificates issued (admin)
// @route   GET /api/certificates/admin/all
exports.getAllCertificates = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const total = await Certificate.countDocuments();
    const certificates = await Certificate.find()
      .populate('student', 'name email')
      .populate('course', 'title')
      .sort('-issuedAt')
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    res.json({ success: true, total, certificates });
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching certificates' });
  }
};