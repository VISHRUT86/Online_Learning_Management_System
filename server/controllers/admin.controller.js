const User        = require('../models/User')
const Course      = require('../models/Course')
const Enrollment  = require('../models/Enrollment')
const Certificate = require('../models/Certificate')
const Progress    = require('../models/Progress')
const Lecture     = require('../models/Lecture')
const {
  deleteFromCloudinary,
  getPublicIdFromUrl,
} = require('../config/cloudinary')
const { sendEmail } = require('../utils/sendEmail')

// ═════════════════════════════════════════════════════════════════════════════
// USER MANAGEMENT
// ═════════════════════════════════════════════════════════════════════════════

// @desc    Get all users
// @route   GET /api/admin/users
exports.getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, role, search } = req.query
    const filter = {}
    if (role)   filter.role = role
    if (search) {
      filter.$or = [
        { name:  { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ]
    }

    const total = await User.countDocuments(filter)
    const users = await User.find(filter)
      .select('-password -refreshToken -emailVerifyToken -resetPasswordToken')
      .sort('-createdAt')
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))

    res.json({
      success: true,
      total,
      page:  Number(page),
      pages: Math.ceil(total / Number(limit)),
      users,
    })
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching users' })
  }
}

// @desc    Get single user by ID
// @route   GET /api/admin/users/:id
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -refreshToken')
    if (!user) return res.status(404).json({ message: 'User not found' })

    const [enrollmentCount, courseCount, certCount] = await Promise.all([
      Enrollment.countDocuments({ student: user._id }),
      Course.countDocuments({ instructor: user._id }),
      Certificate.countDocuments({ student: user._id }),
    ])

    res.json({
      success: true,
      user,
      stats: { enrollmentCount, courseCount, certCount },
    })
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching user' })
  }
}

// @desc    Update user role
// @route   PUT /api/admin/users/:id/role
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body
    if (!['student', 'instructor', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' })
    }
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot change your own role' })
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password')
    if (!user) return res.status(404).json({ message: 'User not found' })

    res.json({ success: true, user })
  } catch (err) {
    res.status(500).json({ message: 'Server error updating role' })
  }
}

// @desc    Enable / disable user account
// @route   PUT /api/admin/users/:id/toggle-status
exports.toggleUserStatus = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot disable your own account' })
    }

    const user = await User.findById(req.params.id)
    if (!user) return res.status(404).json({ message: 'User not found' })

    user.isEmailVerified = !user.isEmailVerified
    await user.save()

    res.json({
      success: true,
      message: `User ${user.isEmailVerified ? 'enabled' : 'disabled'}`,
      user,
    })
  } catch (err) {
    res.status(500).json({ message: 'Server error toggling user status' })
  }
}

// @desc    Delete user and all associated data
// @route   DELETE /api/admin/users/:id
exports.deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot delete your own account' })
    }

    const user = await User.findById(req.params.id)
    if (!user) return res.status(404).json({ message: 'User not found' })

    // Delete instructor courses and Cloudinary media
    if (user.role === 'instructor') {
      const courses = await Course.find({ instructor: user._id })
      for (const course of courses) {
        const lectures = await Lecture.find({ course: course._id })
        for (const lecture of lectures) {
          if (lecture.publicId) {
            await deleteFromCloudinary(lecture.publicId, 'video').catch((err) =>
              console.error('Lecture delete error:', err.message)
            )
          }
        }
        await Lecture.deleteMany({ course: course._id })
        await Enrollment.deleteMany({ course: course._id })
        await Progress.deleteMany({ course: course._id })

        if (course.thumbnail) {
          const publicId = getPublicIdFromUrl(course.thumbnail)
          if (publicId) {
            await deleteFromCloudinary(publicId, 'image').catch((err) =>
              console.error('Thumbnail delete error:', err.message)
            )
          }
        }

        await course.deleteOne()
      }
    }

    // Delete student data
    await Enrollment.deleteMany({ student: user._id })
    await Progress.deleteMany({ student: user._id })
    await Certificate.deleteMany({ student: user._id })

    await user.deleteOne()
    res.json({ success: true, message: 'User and all associated data deleted' })
  } catch (err) {
    res.status(500).json({ message: 'Server error deleting user' })
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// COURSE MANAGEMENT
// ═════════════════════════════════════════════════════════════════════════════

// @desc    Get all courses (any status)
// @route   GET /api/admin/courses
exports.getAllCoursesAdmin = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, search } = req.query
    const filter = {}
    if (status) filter.status = status
    if (search) filter.title  = { $regex: search, $options: 'i' }

    const total   = await Course.countDocuments(filter)
    const courses = await Course.find(filter)
      .populate('instructor', 'name email')
      .sort('-createdAt')
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))

    const coursesWithCount = await Promise.all(
      courses.map(async (c) => {
        const lectureCount = await Lecture.countDocuments({ course: c._id })
        const enrollCount  = await Enrollment.countDocuments({ course: c._id })
        return { ...c.toObject(), lectureCount, enrollCount }
      })
    )

    res.json({
      success: true,
      total,
      page:  Number(page),
      pages: Math.ceil(total / Number(limit)),
      courses: coursesWithCount,
    })
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching all courses' })
  }
}

// @desc    Approve course
// @route   PUT /api/admin/courses/:id/approve
exports.approveCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('instructor', 'name email')
    if (!course) return res.status(404).json({ message: 'Course not found' })

    course.status = 'published'
    await course.save()

    await sendEmail({
      to:      course.instructor.email,
      subject: `Course Approved: ${course.title}`,
      html: `
        <h2>Your course has been approved! 🎉</h2>
        <p>Hi ${course.instructor.name},</p>
        <p>Your course <strong>${course.title}</strong> is now live on the platform.</p>
        <a href="${process.env.CLIENT_URL}/courses/${course._id}"
           style="background:#4f46e5;color:#fff;padding:12px 24px;
                  border-radius:6px;text-decoration:none;display:inline-block;">
          View Course
        </a>
      `,
    })

    res.json({ success: true, course })
  } catch (err) {
    res.status(500).json({ message: 'Server error approving course' })
  }
}

// @desc    Reject course
// @route   PUT /api/admin/courses/:id/reject
exports.rejectCourse = async (req, res) => {
  try {
    const { reason } = req.body
    const course = await Course.findById(req.params.id)
      .populate('instructor', 'name email')
    if (!course) return res.status(404).json({ message: 'Course not found' })

    course.status = 'rejected'
    await course.save()

    await sendEmail({
      to:      course.instructor.email,
      subject: `Course Needs Revision: ${course.title}`,
      html: `
        <h2>Course Review Feedback</h2>
        <p>Hi ${course.instructor.name},</p>
        <p>Your course <strong>${course.title}</strong> requires changes before publishing.</p>
        ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
        <p>Please update your course and resubmit for review.</p>
        <a href="${process.env.CLIENT_URL}/instructor/courses"
           style="background:#4f46e5;color:#fff;padding:12px 24px;
                  border-radius:6px;text-decoration:none;display:inline-block;">
          Edit Course
        </a>
      `,
    })

    res.json({ success: true, course })
  } catch (err) {
    res.status(500).json({ message: 'Server error rejecting course' })
  }
}

// @desc    Admin force-delete any course
// @route   DELETE /api/admin/courses/:id
exports.adminDeleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
    if (!course) return res.status(404).json({ message: 'Course not found' })

    // Delete all lecture videos from Cloudinary
    const lectures = await Lecture.find({ course: course._id })
    for (const lecture of lectures) {
      if (lecture.publicId) {
        await deleteFromCloudinary(lecture.publicId, 'video').catch((err) =>
          console.error(`Lecture video delete error [${lecture.publicId}]:`, err.message)
        )
      }
    }
    await Lecture.deleteMany({ course: course._id })
    await Enrollment.deleteMany({ course: course._id })
    await Progress.deleteMany({ course: course._id })

    // Delete thumbnail from Cloudinary
    if (course.thumbnail) {
      const publicId = getPublicIdFromUrl(course.thumbnail)
      if (publicId) {
        await deleteFromCloudinary(publicId, 'image').catch((err) =>
          console.error('Thumbnail delete error:', err.message)
        )
      }
    }

    await course.deleteOne()
    res.json({ success: true, message: 'Course deleted by admin' })
  } catch (err) {
    res.status(500).json({ message: 'Server error deleting course' })
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// ANALYTICS
// ═════════════════════════════════════════════════════════════════════════════

// @desc    Get full analytics dashboard
// @route   GET /api/admin/analytics
exports.getAnalytics = async (req, res) => {
  try {
    const [
      totalUsers, totalStudents, totalInstructors, totalAdmins,
      totalCourses, publishedCourses, pendingCourses,
      totalEnrollments, totalCertificates,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'instructor' }),
      User.countDocuments({ role: 'admin' }),
      Course.countDocuments(),
      Course.countDocuments({ status: 'published' }),
      Course.countDocuments({ status: 'pending' }),
      Enrollment.countDocuments(),
      Certificate.countDocuments(),
    ])

    // Total revenue
    const revenueAgg = await Enrollment.aggregate([
      { $group: { _id: null, total: { $sum: '$amountPaid' } } },
    ])
    const totalRevenue = revenueAgg[0]?.total || 0

    // Recent 5 enrollments
    const recentEnrollments = await Enrollment.find()
      .sort('-createdAt')
      .limit(5)
      .populate('student', 'name email avatar')
      .populate('course', 'title thumbnail')

    // Top 5 courses by enrollment
    const topCourses = await Course.find({ status: 'published' })
      .sort('-enrollmentCount')
      .limit(5)
      .select('title enrollmentCount thumbnail instructor category rating')
      .populate('instructor', 'name')

    // Monthly enrollment trend — last 12 months
    const twelveMonthsAgo = new Date()
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12)

    const monthlyEnrollments = await Enrollment.aggregate([
      { $match: { createdAt: { $gte: twelveMonthsAgo } } },
      {
        $group: {
          _id: {
            year:  { $year:  '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count:   { $sum: 1 },
          revenue: { $sum: '$amountPaid' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ])

    // Monthly user signups — last 12 months
    const monthlySignups = await User.aggregate([
      { $match: { createdAt: { $gte: twelveMonthsAgo } } },
      {
        $group: {
          _id: {
            year:  { $year:  '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ])

    // Enrollment by category
    const enrollmentByCategory = await Course.aggregate([
      { $match: { status: 'published' } },
      {
        $group: {
          _id:              '$category',
          totalEnrollments: { $sum: '$enrollmentCount' },
          courseCount:      { $sum: 1 },
        },
      },
      { $sort: { totalEnrollments: -1 } },
    ])

    // Pending courses list
    const pendingCoursesList = await Course.find({ status: 'pending' })
      .populate('instructor', 'name email')
      .sort('-createdAt')
      .limit(10)
      .select('title category createdAt instructor')

    // New this month
    const thisMonthStart = new Date()
    thisMonthStart.setDate(1)
    thisMonthStart.setHours(0, 0, 0, 0)

    const [newUsersThisMonth, newEnrollmentsThisMonth] = await Promise.all([
      User.countDocuments({ createdAt: { $gte: thisMonthStart } }),
      Enrollment.countDocuments({ createdAt: { $gte: thisMonthStart } }),
    ])

    res.json({
      success: true,
      stats: {
        totalUsers, totalStudents, totalInstructors, totalAdmins,
        totalCourses, publishedCourses, pendingCourses,
        totalEnrollments, totalCertificates, totalRevenue,
        newUsersThisMonth, newEnrollmentsThisMonth,
      },
      recentEnrollments,
      topCourses,
      monthlyEnrollments,
      monthlySignups,
      enrollmentByCategory,
      pendingCoursesList,
    })
  } catch (err) {
    console.error('Analytics error:', err)
    res.status(500).json({ message: 'Server error fetching analytics' })
  }
}

// @desc    Get revenue breakdown
// @route   GET /api/admin/analytics/revenue
exports.getRevenueAnalytics = async (req, res) => {
  try {
    const { months = 6 } = req.query
    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - Number(months))

    const monthlyRevenue = await Enrollment.aggregate([
      { $match: { createdAt: { $gte: startDate }, amountPaid: { $gt: 0 } } },
      {
        $group: {
          _id: {
            year:  { $year:  '$createdAt' },
            month: { $month: '$createdAt' },
          },
          revenue:      { $sum: '$amountPaid' },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ])

    const topEarningCourses = await Enrollment.aggregate([
      { $match: { amountPaid: { $gt: 0 } } },
      {
        $group: {
          _id:          '$course',
          totalRevenue: { $sum: '$amountPaid' },
          enrollments:  { $sum: 1 },
        },
      },
      { $sort: { totalRevenue: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from:         'courses',
          localField:   '_id',
          foreignField: '_id',
          as:           'course',
        },
      },
      { $unwind: '$course' },
      {
        $project: {
          'course.title':     1,
          'course.thumbnail': 1,
          totalRevenue:       1,
          enrollments:        1,
        },
      },
    ])

    res.json({ success: true, monthlyRevenue, topEarningCourses })
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching revenue analytics' })
  }
}