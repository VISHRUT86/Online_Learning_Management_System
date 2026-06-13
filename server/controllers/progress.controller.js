const Progress = require('../models/Progress');
const Lecture = require('../models/Lecture');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const generateCertificate = require('../utils/generateCertificate');

// @desc    Mark a lecture as completed
// @route   POST /api/progress/lecture/:lectureId/complete
exports.markLectureComplete = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.lectureId);
    if (!lecture) return res.status(404).json({ message: 'Lecture not found' });

    const courseId = lecture.course;

    const enrolled = await Enrollment.findOne({ student: req.user._id, course: courseId });
    if (!enrolled) return res.status(403).json({ message: 'Not enrolled in this course' });

    let progress = await Progress.findOne({ student: req.user._id, course: courseId });
    if (!progress) {
      progress = await Progress.create({
        student: req.user._id,
        course: courseId,
        completedLectures: [],
      });
    }

    const alreadyDone = progress.completedLectures.map(id => id.toString()).includes(lecture._id.toString());
    if (!alreadyDone) {
      progress.completedLectures.push(lecture._id);
    }
    progress.lastWatchedLecture = lecture._id;

    // Recalculate completion percentage
    const totalLectures = await Lecture.countDocuments({ course: courseId });
    progress.completionPercentage = totalLectures > 0
      ? Math.round((progress.completedLectures.length / totalLectures) * 100)
      : 0;

    // Trigger certificate when fully complete
    if (progress.completionPercentage === 100 && !progress.isCompleted) {
      progress.isCompleted = true;
      progress.completedAt = new Date();
      generateCertificate(req.user._id, courseId).catch(err =>
        console.error('Certificate generation failed:', err)
      );
    }

    await progress.save();
    res.json({ success: true, progress });
  } catch (err) {
    res.status(500).json({ message: 'Server error marking lecture complete' });
  }
};

// @desc    Mark a lecture as incomplete (undo)
// @route   POST /api/progress/lecture/:lectureId/incomplete
exports.markLectureIncomplete = async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.lectureId);
    if (!lecture) return res.status(404).json({ message: 'Lecture not found' });

    const progress = await Progress.findOne({ student: req.user._id, course: lecture.course });
    if (!progress) return res.status(404).json({ message: 'Progress record not found' });

    progress.completedLectures = progress.completedLectures.filter(
      id => id.toString() !== lecture._id.toString()
    );

    const totalLectures = await Lecture.countDocuments({ course: lecture.course });
    progress.completionPercentage = totalLectures > 0
      ? Math.round((progress.completedLectures.length / totalLectures) * 100)
      : 0;

    if (progress.completionPercentage < 100) {
      progress.isCompleted = false;
      progress.completedAt = undefined;
    }

    await progress.save();
    res.json({ success: true, progress });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get progress for a specific course
// @route   GET /api/progress/course/:courseId
exports.getCourseProgress = async (req, res) => {
  try {
    const enrolled = await Enrollment.findOne({
      student: req.user._id,
      course: req.params.courseId,
    });
    if (!enrolled) return res.status(403).json({ message: 'Not enrolled' });

    const progress = await Progress.findOne({
      student: req.user._id,
      course: req.params.courseId,
    }).populate('lastWatchedLecture', 'title order');

    const totalLectures = await Lecture.countDocuments({ course: req.params.courseId });

    res.json({
      success: true,
      progress: progress || { completionPercentage: 0, completedLectures: [], isCompleted: false },
      totalLectures,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching progress' });
  }
};

// @desc    Get all progress for the logged-in student
// @route   GET /api/progress/my
exports.getMyProgress = async (req, res) => {
  try {
    const allProgress = await Progress.find({ student: req.user._id })
      .populate('course', 'title thumbnail category')
      .populate('lastWatchedLecture', 'title order');

    res.json({ success: true, progress: allProgress });
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching your progress' });
  }
};

// @desc    Get progress for a course — instructor view of all students
// @route   GET /api/progress/course/:courseId/instructor
exports.getCourseProgressInstructor = async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Not authorised' });

    const allProgress = await Progress.find({ course: req.params.courseId })
      .populate('student', 'name email avatar')
      .sort('-completionPercentage');

    const stats = {
      total: allProgress.length,
      completed: allProgress.filter(p => p.isCompleted).length,
      inProgress: allProgress.filter(p => p.completionPercentage > 0 && !p.isCompleted).length,
      notStarted: allProgress.filter(p => p.completionPercentage === 0).length,
      avgCompletion: allProgress.length
        ? Math.round(allProgress.reduce((sum, p) => sum + p.completionPercentage, 0) / allProgress.length)
        : 0,
    };

    res.json({ success: true, stats, progress: allProgress });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Reset progress for a course (student-initiated)
// @route   DELETE /api/progress/course/:courseId/reset
exports.resetProgress = async (req, res) => {
  try {
    const enrolled = await Enrollment.findOne({ student: req.user._id, course: req.params.courseId });
    if (!enrolled) return res.status(403).json({ message: 'Not enrolled' });

    await Progress.findOneAndUpdate(
      { student: req.user._id, course: req.params.courseId },
      {
        completedLectures: [],
        lastWatchedLecture: undefined,
        completionPercentage: 0,
        isCompleted: false,
        completedAt: undefined,
      }
    );

    res.json({ success: true, message: 'Progress reset successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error resetting progress' });
  }
};