const Lecture  = require('../models/Lecture')
const Course   = require('../models/Course')
const Enrollment = require('../models/Enrollment')
const Progress = require('../models/Progress')
const { deleteFromCloudinary } = require('../config/cloudinary')

// @desc    Get all lectures for a course
// @route   GET /api/lectures/course/:courseId
exports.getLectures = async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId)
    if (!course) return res.status(404).json({ message: 'Course not found' })

    const isOwner = course.instructor.toString() === req.user._id.toString()
    const isAdmin = req.user.role === 'admin'

    const enrolled = await Enrollment.findOne({
      student: req.user._id,
      course:  req.params.courseId,
    })

    if (!isOwner && !isAdmin && !enrolled) {
      return res.status(403).json({ message: 'You must be enrolled to access lectures' })
    }

    const lectures = await Lecture.find({ course: req.params.courseId }).sort('order')

    // Attach completed status for students
    let completedLectures = []
    if (!isOwner && !isAdmin) {
      const progress = await Progress.findOne({
        student: req.user._id,
        course:  req.params.courseId,
      })
      completedLectures = progress?.completedLectures.map((id) => id.toString()) || []
    }

    const result = lectures.map((l) => ({
      ...l.toObject(),
      isCompleted: completedLectures.includes(l._id.toString()),
    }))

    res.json({ success: true, lectures: result })
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching lectures' })
  }
}

// @desc    Get single lecture by ID
// @route   GET /api/lectures/:id
exports.getLectureById = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.id)
      .populate('course', 'instructor title')
    if (!lecture) return res.status(404).json({ message: 'Lecture not found' })

    const course   = lecture.course
    const isOwner  = course.instructor.toString() === req.user._id.toString()
    const isAdmin  = req.user.role === 'admin'

    if (!isOwner && !isAdmin) {
      if (!lecture.isFreePreview) {
        const enrolled = await Enrollment.findOne({
          student: req.user._id,
          course:  course._id,
        })
        if (!enrolled) {
          return res.status(403).json({
            message: 'Enroll in this course to watch this lecture',
          })
        }
      }
    }

    res.json({ success: true, lecture })
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching lecture' })
  }
}

// @desc    Create / upload a lecture
// @route   POST /api/lectures/course/:courseId
exports.createLecture = async (req, res) => {
  try {
    const { title, description, order, isFreePreview, duration } = req.body

    const course = await Course.findById(req.params.courseId)
    if (!course) return res.status(404).json({ message: 'Course not found' })

    if (course.instructor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the course instructor can add lectures' })
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Video file is required' })
    }

    // Determine order — append at end if not specified
    let lectureOrder = order
    if (!lectureOrder) {
      const lastLecture = await Lecture.findOne({ course: course._id }).sort('-order')
      lectureOrder = lastLecture ? lastLecture.order + 1 : 1
    }

    const lecture = await Lecture.create({
      course:        req.params.courseId,
      title,
      description,
      order:         Number(lectureOrder),
      isFreePreview: isFreePreview === 'true' || isFreePreview === true,
      videoUrl:      req.file.path,      // Cloudinary secure URL
      publicId:      req.file.filename,  // Cloudinary public_id
      duration:      Number(duration) || 0,
    })

    // Update course total duration
    await Course.findByIdAndUpdate(req.params.courseId, {
      $inc: { totalDuration: Number(duration) || 0 },
    })

    res.status(201).json({ success: true, lecture })
  } catch (err) {
    console.error('Create lecture error:', err)
    res.status(500).json({ message: 'Server error creating lecture' })
  }
}

// @desc    Update lecture metadata
// @route   PUT /api/lectures/:id
exports.updateLecture = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.id)
      .populate('course', 'instructor')
    if (!lecture) return res.status(404).json({ message: 'Lecture not found' })

    if (
      lecture.course.instructor.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ message: 'Not authorised to update this lecture' })
    }

    const { title, description, order, isFreePreview, duration } = req.body
    const oldDuration = lecture.duration

    if (title       !== undefined) lecture.title         = title
    if (description !== undefined) lecture.description   = description
    if (order       !== undefined) lecture.order         = Number(order)
    if (isFreePreview !== undefined) {
      lecture.isFreePreview = isFreePreview === 'true' || isFreePreview === true
    }
    if (duration !== undefined) {
      lecture.duration = Number(duration)
      const diff = Number(duration) - oldDuration
      await Course.findByIdAndUpdate(lecture.course._id, {
        $inc: { totalDuration: diff },
      })
    }

    await lecture.save()
    res.json({ success: true, lecture })
  } catch (err) {
    res.status(500).json({ message: 'Server error updating lecture' })
  }
}

// @desc    Delete lecture and remove video from Cloudinary
// @route   DELETE /api/lectures/:id
exports.deleteLecture = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.id)
      .populate('course', 'instructor')
    if (!lecture) return res.status(404).json({ message: 'Lecture not found' })

    if (
      lecture.course.instructor.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ message: 'Not authorised to delete this lecture' })
    }

    // Delete video from Cloudinary
    if (lecture.publicId) {
      await deleteFromCloudinary(lecture.publicId, 'video').catch((err) =>
        console.error('Cloudinary video delete error:', err.message)
      )
    }

    // Update course total duration
    await Course.findByIdAndUpdate(lecture.course._id, {
      $inc: { totalDuration: -lecture.duration },
    })

    // Remove lecture from all progress records
    await Progress.updateMany(
      { course: lecture.course._id },
      { $pull: { completedLectures: lecture._id } }
    )

    await lecture.deleteOne()
    res.json({ success: true, message: 'Lecture deleted successfully' })
  } catch (err) {
    res.status(500).json({ message: 'Server error deleting lecture' })
  }
}

// @desc    Reorder lectures in bulk
// @route   PUT /api/lectures/reorder/:courseId
exports.reorderLectures = async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId)
    if (!course) return res.status(404).json({ message: 'Course not found' })

    if (course.instructor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the instructor can reorder lectures' })
    }

    const { orderedIds } = req.body
    if (!Array.isArray(orderedIds)) {
      return res.status(400).json({ message: 'orderedIds must be an array' })
    }

    const bulkOps = orderedIds.map((id, index) => ({
      updateOne: {
        filter: { _id: id, course: req.params.courseId },
        update: { order: index + 1 },
      },
    }))
    await Lecture.bulkWrite(bulkOps)

    const lectures = await Lecture.find({ course: req.params.courseId }).sort('order')
    res.json({ success: true, lectures })
  } catch (err) {
    res.status(500).json({ message: 'Server error reordering lectures' })
  }
}

// @desc    Add resource link to lecture
// @route   POST /api/lectures/:id/resources
exports.addResource = async (req, res) => {
  try {
    const { name, url } = req.body

    const lecture = await Lecture.findById(req.params.id)
      .populate('course', 'instructor')
    if (!lecture) return res.status(404).json({ message: 'Lecture not found' })

    if (lecture.course.instructor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorised' })
    }

    lecture.resources.push({ name, url })
    await lecture.save()

    res.json({ success: true, resources: lecture.resources })
  } catch (err) {
    res.status(500).json({ message: 'Server error adding resource' })
  }
}