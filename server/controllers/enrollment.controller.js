const Enrollment = require('../models/Enrollment')
const Course     = require('../models/Course')
const Progress   = require('../models/Progress')
const User       = require('../models/User')
const crypto     = require('crypto')
const { sendEmail } = require('../utils/sendEmail')

// ─── INITIALIZE RAZORPAY ONCE AT TOP LEVEL ────────────────────────────────────
// Do NOT create inside the function — creates new instance on every request

let razorpayInstance = null

const getRazorpay = () => {
  if (!razorpayInstance) {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      throw new Error(
        'RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be set in .env file'
      )
    }
    const Razorpay = require('razorpay')
    razorpayInstance = new Razorpay({
      key_id:     process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
  }
  return razorpayInstance
}

// @desc    Create Razorpay order for paid course enrollment
// @route   POST /api/enrollment/create-order
exports.createPaymentOrder = async (req, res) => {
  try {
    const { courseId } = req.body

    if (!courseId) {
      return res.status(400).json({
        success: false,
        message: 'courseId is required',
      })
    }

    const course = await Course.findById(courseId)
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      })
    }

    if (course.price === 0) {
      return res.status(400).json({
        success: false,
        message: 'This is a free course. Use the free enrollment endpoint.',
      })
    }

    if (course.status !== 'published') {
      return res.status(400).json({
        success: false,
        message: 'This course is not available for enrollment',
      })
    }

    const existing = await Enrollment.findOne({
      student: req.user._id,
      course:  courseId,
    })
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'You are already enrolled in this course',
      })
    }

    const razorpay = getRazorpay()

    // ── Receipt must be max 40 characters ────────────────────────────────
    const shortUserId  = req.user._id.toString().slice(-6)
    const shortTime    = Date.now().toString().slice(-10)
    const receipt      = `lms_${shortUserId}_${shortTime}`
    // Example result  : "lms_abc123_1234567890" = 21 chars ✅

    const orderOptions = {
      amount:   course.price * 100, // paise
      currency: 'INR',
      receipt,                      // ✅ max 40 chars
      notes: {
        courseId:   courseId.toString(),
        courseName: course.title,
        userId:     req.user._id.toString(),
        userEmail:  req.user.email,
      },
    }

    console.log('Creating Razorpay order with receipt:', receipt)

    const order = await razorpay.orders.create(orderOptions)

    console.log('Razorpay order created:', order.id)

    res.status(200).json({
      success:    true,
      orderId:    order.id,
      amount:     order.amount,
      currency:   order.currency,
      courseName: course.title,
      courseId:   course._id,
      keyId:      process.env.RAZORPAY_KEY_ID,
    })
  } catch (err) {
    console.error('Create payment order error:', err)

    if (err.statusCode === 401) {
      return res.status(500).json({
        success: false,
        message: 'Razorpay authentication failed. Check your API keys in .env file.',
      })
    }

    if (err.statusCode === 400) {
      return res.status(400).json({
        success: false,
        message: `Razorpay error: ${err.error?.description || err.message}`,
      })
    }

    res.status(500).json({
      success: false,
      message: err.message || 'Server error creating payment order',
    })
  }
}

// @desc    Enroll in a course (free or after payment verification)
// @route   POST /api/enrollment/enroll
exports.enrollCourse = async (req, res) => {
  try {
    const {
      courseId,
      paymentId,
      razorpayOrderId,
      razorpaySignature,
    } = req.body

    if (!courseId) {
      return res.status(400).json({
        success: false,
        message: 'courseId is required',
      })
    }

    const course = await Course.findById(courseId)
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      })
    }

    if (course.status !== 'published') {
      return res.status(400).json({
        success: false,
        message: 'This course is not available for enrollment',
      })
    }

    // Check duplicate enrollment
    const existing = await Enrollment.findOne({
      student: req.user._id,
      course:  courseId,
    })
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'You are already enrolled in this course',
      })
    }

    // ── PAID COURSE — verify Razorpay payment signature ───────────────────
    if (course.price > 0) {
      if (!paymentId || !razorpayOrderId || !razorpaySignature) {
        return res.status(400).json({
          success: false,
          message: 'Payment information required. Please complete payment first.',
        })
      }

      // Verify signature
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpayOrderId}|${paymentId}`)
        .digest('hex')

      if (expectedSignature !== razorpaySignature) {
        return res.status(400).json({
          success: false,
          message: 'Payment verification failed. Invalid signature.',
        })
      }

      console.log('Payment verified successfully:', paymentId)
    }

    // ── Create enrollment ──────────────────────────────────────────────────
    const enrollment = await Enrollment.create({
      student:    req.user._id,
      course:     courseId,
      paymentId:  paymentId || null,
      amountPaid: course.price,
    })

    // Increment enrollment count on course
    await Course.findByIdAndUpdate(courseId, {
      $inc: { enrollmentCount: 1 },
    })

    // Create initial progress record
    await Progress.create({
      student:              req.user._id,
      course:               courseId,
      completedLectures:    [],
      completionPercentage: 0,
    })

    // Send enrollment confirmation email
    const student = await User.findById(req.user._id)
    await sendEmail({
      to:      student.email,
      subject: `Enrollment Confirmed: ${course.title}`,
      html: `
        <h2>You're enrolled! 🎉</h2>
        <p>Hi ${student.name},</p>
        <p>You have successfully enrolled in
          <strong>${course.title}</strong>.
        </p>
        ${course.price > 0
          ? `<p>Amount paid: <strong>₹${course.price}</strong></p>
             <p>Payment ID: <code>${paymentId}</code></p>`
          : '<p>This is a free course.</p>'
        }
        <a href="${process.env.CLIENT_URL}/learn/${course._id}"
           style="background:#4f46e5;color:#fff;padding:12px 24px;
                  border-radius:6px;text-decoration:none;display:inline-block;">
          Start Learning
        </a>
      `,
    }).catch((err) =>
      console.error('Enrollment email failed:', err.message)
    )

    await enrollment.populate([
      { path: 'course',   select: 'title thumbnail instructor price' },
      { path: 'student',  select: 'name email' },
    ])

    res.status(201).json({
      success:    true,
      enrollment,
      message:    course.price > 0
        ? 'Payment successful! You are now enrolled.'
        : 'Enrolled successfully!',
    })
  } catch (err) {
    console.error('Enroll error:', err)
    res.status(500).json({
      success: false,
      message: err.message || 'Server error during enrollment',
    })
  }
}

// @desc    Get all enrolled courses for logged-in student
// @route   GET /api/enrollment/my
exports.getMyEnrollments = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({
      student:  req.user._id,
      isActive: true,
    })
      .populate({
        path:     'course',
        populate: { path: 'instructor', select: 'name avatar' },
      })
      .sort('-enrolledAt')

    // Attach progress to each enrollment
    const result = await Promise.all(
      enrollments.map(async (enrollment) => {
        const progress = await Progress.findOne({
          student: req.user._id,
          course:  enrollment.course._id,
        }).select('completionPercentage isCompleted lastWatchedLecture completedLectures')

        return {
          ...enrollment.toObject(),
          progress: progress || {
            completionPercentage: 0,
            isCompleted:          false,
          },
        }
      })
    )

    res.json({ success: true, enrollments: result })
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching enrollments' })
  }
}

// @desc    Check if current user is enrolled in a course
// @route   GET /api/enrollment/course/:courseId
exports.checkEnrollment = async (req, res) => {
  try {
    const enrollment = await Enrollment.findOne({
      student:  req.user._id,
      course:   req.params.courseId,
      isActive: true,
    })

    res.json({
      success:    true,
      isEnrolled: !!enrollment,
      enrollment: enrollment || null,
    })
  } catch (err) {
    res.status(500).json({ message: 'Server error checking enrollment' })
  }
}

// @desc    Get all students enrolled in a course (instructor view)
// @route   GET /api/enrollment/students/:courseId
exports.getCourseStudents = async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId)
    if (!course) {
      return res.status(404).json({ message: 'Course not found' })
    }

    if (
      course.instructor.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ message: 'Not authorised to view this data' })
    }

    const enrollments = await Enrollment.find({
      course:   req.params.courseId,
      isActive: true,
    })
      .populate('student', 'name email avatar createdAt')
      .sort('-enrolledAt')

    const result = await Promise.all(
      enrollments.map(async (e) => {
        const progress = await Progress.findOne({
          student: e.student._id,
          course:  req.params.courseId,
        }).select('completionPercentage isCompleted completedLectures')

        return { ...e.toObject(), progress }
      })
    )

    res.json({ success: true, count: result.length, students: result })
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching enrolled students' })
  }
}

// @desc    Unenroll from a course
// @route   DELETE /api/enrollment/unenroll/:courseId
exports.unenroll = async (req, res) => {
  try {
    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course:  req.params.courseId,
    })

    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment not found' })
    }

    // Soft-delete paid enrollments to keep payment record
    if (enrollment.amountPaid > 0) {
      enrollment.isActive = false
      await enrollment.save()
    } else {
      await enrollment.deleteOne()
    }

    await Course.findByIdAndUpdate(req.params.courseId, {
      $inc: { enrollmentCount: -1 },
    })

    res.json({ success: true, message: 'Unenrolled from course successfully' })
  } catch (err) {
    res.status(500).json({ message: 'Server error during unenrollment' })
  }
}