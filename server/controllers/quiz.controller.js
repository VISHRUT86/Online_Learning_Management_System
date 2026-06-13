const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

// @desc    Create a quiz for a course
// @route   POST /api/quiz/course/:courseId
exports.createQuiz = async (req, res) => {
  try {
    const { title, questions, passingScore, timeLimit, lectureId } = req.body;

    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (course.instructor.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Only the instructor can create quizzes' });

    if (!questions || !Array.isArray(questions) || questions.length === 0)
      return res.status(400).json({ message: 'At least one question is required' });

    // Validate each question has at least one correct option
    for (const q of questions) {
      const hasCorrect = q.options.some(o => o.isCorrect);
      if (!hasCorrect)
        return res.status(400).json({ message: `Question "${q.questionText}" has no correct answer` });
    }

    const quiz = await Quiz.create({
      course: req.params.courseId,
      lecture: lectureId || undefined,
      title,
      questions,
      passingScore: passingScore || 60,
      timeLimit: timeLimit || 0,
    });

    res.status(201).json({ success: true, quiz });
  } catch (err) {
    res.status(500).json({ message: 'Server error creating quiz' });
  }
};

// @desc    Get all quizzes for a course (without correct answers)
// @route   GET /api/quiz/course/:courseId
exports.getCourseQuizzes = async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const isInstructor = course.instructor.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isInstructor && !isAdmin) {
      const enrolled = await Enrollment.findOne({ student: req.user._id, course: req.params.courseId });
      if (!enrolled) return res.status(403).json({ message: 'Must be enrolled to access quizzes' });
    }

    let quizzes = await Quiz.find({ course: req.params.courseId });

    // Strip correct answers for students
    if (!isInstructor && !isAdmin) {
      quizzes = quizzes.map(quiz => {
        const q = quiz.toObject();
        q.questions = q.questions.map(question => ({
          ...question,
          options: question.options.map(o => ({ text: o.text, _id: o._id })),
          explanation: undefined,
        }));
        return q;
      });
    }

    // Attach attempt info for students
    const result = await Promise.all(
      quizzes.map(async (quiz) => {
        const attempts = await QuizAttempt.find({
          student: req.user._id,
          quiz: quiz._id || quiz.id,
        }).sort('-createdAt').select('score percentage passed attemptNumber completedAt');

        return {
          ...quiz,
          myAttempts: attempts,
          bestScore: attempts.length ? Math.max(...attempts.map(a => a.percentage)) : null,
          hasPassed: attempts.some(a => a.passed),
        };
      })
    );

    res.json({ success: true, quizzes: result });
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching quizzes' });
  }
};

// @desc    Get single quiz
// @route   GET /api/quiz/:quizId
exports.getQuizById = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId).populate('course', 'instructor');
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    const isInstructor = quiz.course.instructor.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isInstructor && !isAdmin) {
      const enrolled = await Enrollment.findOne({ student: req.user._id, course: quiz.course._id });
      if (!enrolled) return res.status(403).json({ message: 'Must be enrolled' });

      // Strip correct answers
      const q = quiz.toObject();
      q.questions = q.questions.map(question => ({
        ...question,
        options: question.options.map(o => ({ text: o.text, _id: o._id })),
        explanation: undefined,
      }));
      return res.json({ success: true, quiz: q });
    }

    res.json({ success: true, quiz });
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching quiz' });
  }
};

// @desc    Submit quiz attempt
// @route   POST /api/quiz/:quizId/attempt
exports.submitAttempt = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId).populate('course');
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    const enrolled = await Enrollment.findOne({ student: req.user._id, course: quiz.course._id });
    if (!enrolled) return res.status(403).json({ message: 'You must be enrolled to attempt quizzes' });

    const { answers } = req.body; // [{ questionId, selectedOption (0-based index) }]
    if (!answers || !Array.isArray(answers))
      return res.status(400).json({ message: 'Answers array is required' });

    let score = 0;
    let totalMarks = 0;

    const gradedAnswers = quiz.questions.map((question) => {
      totalMarks += question.marks;
      const studentAnswer = answers.find(a => a.questionId.toString() === question._id.toString());
      const selectedIndex = studentAnswer?.selectedOption ?? -1;
      const isCorrect =
        selectedIndex >= 0 &&
        selectedIndex < question.options.length &&
        question.options[selectedIndex]?.isCorrect === true;

      if (isCorrect) score += question.marks;

      const correctIndex = question.options.findIndex(o => o.isCorrect);
      return {
        questionId: question._id,
        questionText: question.questionText,
        selectedOption: selectedIndex,
        isCorrect,
        correctOption: correctIndex,
        explanation: question.explanation || null,
        marks: isCorrect ? question.marks : 0,
        maxMarks: question.marks,
      };
    });

    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    const passed = percentage >= quiz.passingScore;

    const prevCount = await QuizAttempt.countDocuments({ student: req.user._id, quiz: quiz._id });

    const attempt = await QuizAttempt.create({
      student: req.user._id,
      quiz: quiz._id,
      answers: answers,
      score,
      totalMarks,
      percentage,
      passed,
      attemptNumber: prevCount + 1,
      completedAt: new Date(),
    });

    res.json({
      success: true,
      result: {
        score,
        totalMarks,
        percentage,
        passed,
        passingScore: quiz.passingScore,
        attemptNumber: prevCount + 1,
        gradedAnswers,
        attemptId: attempt._id,
      },
    });
  } catch (err) {
    console.error('Submit attempt error:', err);
    res.status(500).json({ message: 'Server error submitting quiz' });
  }
};

// @desc    Get my attempts for a quiz
// @route   GET /api/quiz/:quizId/attempts/me
exports.getMyAttempts = async (req, res) => {
  try {
    const attempts = await QuizAttempt.find({
      student: req.user._id,
      quiz: req.params.quizId,
    }).sort('-createdAt');

    res.json({ success: true, attempts });
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching attempts' });
  }
};

// @desc    Get all student results for a course's quizzes (instructor)
// @route   GET /api/quiz/course/:courseId/results
exports.getCourseResults = async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Not authorised' });

    const quizzes = await Quiz.find({ course: req.params.courseId });
    const quizIds = quizzes.map(q => q._id);

    const attempts = await QuizAttempt.find({ quiz: { $in: quizIds } })
      .populate('student', 'name email avatar')
      .populate('quiz', 'title passingScore')
      .sort('-createdAt');

    // Aggregate: best attempt per student per quiz
    const summaryMap = {};
    for (const attempt of attempts) {
      const key = `${attempt.student._id}_${attempt.quiz._id}`;
      if (!summaryMap[key] || attempt.percentage > summaryMap[key].percentage) {
        summaryMap[key] = attempt;
      }
    }

    const summary = Object.values(summaryMap);

    res.json({ success: true, quizzes, attempts: summary, totalAttempts: attempts.length });
  } catch (err) {
    res.status(500).json({ message: 'Server error fetching course results' });
  }
};

// @desc    Update quiz
// @route   PUT /api/quiz/:quizId
exports.updateQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId).populate('course', 'instructor');
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    if (quiz.course.instructor.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Not authorised' });

    const { title, questions, passingScore, timeLimit } = req.body;
    if (title) quiz.title = title;
    if (questions) quiz.questions = questions;
    if (passingScore) quiz.passingScore = passingScore;
    if (timeLimit !== undefined) quiz.timeLimit = timeLimit;

    await quiz.save();
    res.json({ success: true, quiz });
  } catch (err) {
    res.status(500).json({ message: 'Server error updating quiz' });
  }
};

// @desc    Delete quiz
// @route   DELETE /api/quiz/:quizId
exports.deleteQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId).populate('course', 'instructor');
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    if (quiz.course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Not authorised' });

    await QuizAttempt.deleteMany({ quiz: quiz._id });
    await quiz.deleteOne();
    res.json({ success: true, message: 'Quiz deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error deleting quiz' });
  }
};