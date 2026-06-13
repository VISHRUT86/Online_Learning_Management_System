const mongoose = require("mongoose");

const answerSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, "Question ID is required"],
    },

    selectedOption: {
      type: Number, // index of option (0,1,2,3...)
      required: [true, "Selected option is required"],
      min: [0, "Selected option index cannot be negative"],
    },
  },
  { _id: false }
);

const quizAttemptSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student ID is required"],
    },

    quiz: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quiz",
      required: [true, "Quiz ID is required"],
    },

    answers: {
      type: [answerSchema],
      default: [],
    },

    score: {
      type: Number,
      default: 0,
      min: [0, "Score cannot be negative"],
    },

    totalMarks: {
      type: Number,
      default: 0,
      min: [0, "Total marks cannot be negative"],
    },

    percentage: {
      type: Number,
      default: 0,
      min: [0, "Percentage cannot be less than 0"],
      max: [100, "Percentage cannot be more than 100"],
    },

    passed: {
      type: Boolean,
      default: false,
    },

    attemptNumber: {
      type: Number,
      default: 1,
      min: [1, "Attempt number must be at least 1"],
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Index for faster lookup
quizAttemptSchema.index({ student: 1, quiz: 1 });

const QuizAttempt =
  mongoose.models.QuizAttempt ||
  mongoose.model("QuizAttempt", quizAttemptSchema);

module.exports = QuizAttempt;