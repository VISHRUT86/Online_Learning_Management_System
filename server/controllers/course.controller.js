const Course     = require('../models/Course')
const Lecture    = require('../models/Lecture')
const Enrollment = require('../models/Enrollment')
const {
  deleteFromCloudinary,
  getPublicIdFromUrl,
} = require('../config/cloudinary')

// @desc    Get all published courses (public, paginated, filterable)
// @route   GET /api/courses
exports.getAllCourses = async (req, res) => {
  try {
    const {
      page = 1, limit = 12, category,
      search, sort = '-createdAt',
      minPrice, maxPrice,
    } = req.query

    const filter = { status: 'published' }
    if (category) filter.category = category
    if (search) {
      filter.$or = [
        { title:       { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags:        { $in: [new RegExp(search, 'i')] } },
      ]
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {}
      if (minPrice !== undefined) filter.price.$gte = Number(minPrice)
      if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice)
    }

    const total   = await Course.countDocuments(filter)
    const courses = await Course.find(filter)
      .populate('instructor', 'name avatar')
      .select('-__v')
      .sort(sort)
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))

    res.json({
      success: true,
      total,
      page:  Number(page),
      pages: Math.ceil(total / Number(limit)),
      courses,
    })
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching courses' })
  }
}

// @desc    Get single course by ID
// @route   GET /api/courses/:id
exports.getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('instructor', 'name avatar email')
    if (!course) return res.status(404).json({ message: 'Course not found' })

    const isOwner = req.user && (
      course.instructor._id.toString() === req.user._id.toString() ||
      req.user.role === 'admin'
    )

    let isEnrolled = false
    if (req.user) {
      const enrollment = await Enrollment.findOne({
        student: req.user._id,
        course:  course._id,
      })
      isEnrolled = !!enrollment
    }

    const lectures = await Lecture.find({ course: course._id })
      .sort('order')
      .select(isEnrolled || isOwner ? '' : 'title duration order isFreePreview')

    const lectureData = lectures.map((l) => {
      if (isEnrolled || isOwner || l.isFreePreview) return l
      const obj = l.toObject()
      delete obj.videoUrl
      return obj
    })

    res.json({ success: true, course, lectures: lectureData, isEnrolled })
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching course' })
  }
}

// @desc    Create course
// @route   POST /api/courses
exports.createCourse = async (req, res) => {
  try {
    const { title, description, category, price, tags } = req.body

    if (!title || !description || !category) {
      return res.status(400).json({ message: 'Title, description and category are required' })
    }

    const course = await Course.create({
      title,
      description,
      category,
      price:      Number(price) || 0,
      tags:       tags ? JSON.parse(tags) : [],
      instructor: req.user._id,
      thumbnail:  req.file ? req.file.path : '',
      status:     'pending', // requires admin approval
    })

    await course.populate('instructor', 'name avatar')
    res.status(201).json({ success: true, course })
  } catch (err) {
    console.error('Create course error:', err)
    res.status(500).json({ message: 'Server error creating course' })
  }
}

// @desc    Update course
// @route   PUT /api/courses/:id
exports.updateCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
    if (!course) return res.status(404).json({ message: 'Course not found' })

    const isOwner = course.instructor.toString() === req.user._id.toString()
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorised to update this course' })
    }

    const { title, description, category, price, tags, status } = req.body

    if (title)       course.title       = title
    if (description) course.description = description
    if (category)    course.category    = category
    if (price !== undefined) course.price = Number(price)
    if (tags) course.tags = JSON.parse(tags)

    // Only admin can change status directly
    if (status && req.user.role === 'admin') course.status = status

    // New thumbnail uploaded — delete old one from Cloudinary first
    if (req.file) {
      if (course.thumbnail) {
        const oldPublicId = getPublicIdFromUrl(course.thumbnail)
        if (oldPublicId) {
          await deleteFromCloudinary(oldPublicId, 'image').catch((err) =>
            console.error('Old thumbnail delete error:', err.message)
          )
        }
      }
      course.thumbnail = req.file.path
    }

    // Instructor resubmits after rejection
    if (isOwner && course.status === 'rejected') course.status = 'pending'

    await course.save()
    await course.populate('instructor', 'name avatar')
    res.json({ success: true, course })
  } catch (err) {
    res.status(500).json({ message: 'Server error updating course' })
  }
}

// @desc    Delete course
// @route   DELETE /api/courses/:id
exports.deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
    if (!course) return res.status(404).json({ message: 'Course not found' })

    const isOwner = course.instructor.toString() === req.user._id.toString()
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorised to delete this course' })
    }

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

    // Delete course thumbnail from Cloudinary
    if (course.thumbnail) {
      const publicId = getPublicIdFromUrl(course.thumbnail)
      if (publicId) {
        await deleteFromCloudinary(publicId, 'image').catch((err) =>
          console.error('Thumbnail delete error:', err.message)
        )
      }
    }

    // Delete enrollments and progress
    await Enrollment.deleteMany({ course: course._id })

    await course.deleteOne()
    res.json({ success: true, message: 'Course and all related data deleted' })
  } catch (err) {
    res.status(500).json({ message: 'Server error deleting course' })
  }
}

// @desc    Get instructor's own courses
// @route   GET /api/courses/instructor/my
exports.getMyCourses = async (req, res) => {
  try {
    const courses = await Course.find({ instructor: req.user._id })
      .sort('-createdAt')
      .select('-__v')

    const coursesWithStats = await Promise.all(
      courses.map(async (course) => {
        const lectureCount    = await Lecture.countDocuments({ course: course._id })
        const enrollmentCount = await Enrollment.countDocuments({ course: course._id })
        return { ...course.toObject(), lectureCount, enrollmentCount }
      })
    )

    res.json({ success: true, courses: coursesWithStats })
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching your courses' })
  }
}

// @desc    Get all distinct categories
// @route   GET /api/courses/categories
exports.getCategories = async (req, res) => {
  try {
    const categories = await Course.distinct('category', { status: 'published' })
    res.json({ success: true, categories })
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching categories' })
  }
}

// @desc    Rate a course (enrolled students only)
// @route   POST /api/courses/:id/rate
exports.rateCourse = async (req, res) => {
  try {
    const { rating } = req.body
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' })
    }

    const enrolled = await Enrollment.findOne({
      student: req.user._id,
      course:  req.params.id,
    })
    if (!enrolled) {
      return res.status(403).json({ message: 'You must be enrolled to rate this course' })
    }

    const course = await Course.findById(req.params.id)
    if (!course) return res.status(404).json({ message: 'Course not found' })

    // Rolling average
    const newTotal       = course.rating * course.ratingCount + Number(rating)
    course.ratingCount  += 1
    course.rating        = parseFloat((newTotal / course.ratingCount).toFixed(1))
    await course.save()

    res.json({ success: true, rating: course.rating, ratingCount: course.ratingCount })
  } catch (err) {
    res.status(500).json({ message: 'Server error rating course' })
  }
}