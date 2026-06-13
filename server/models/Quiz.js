const mongoose = require("mongoose");

const optionSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, "Option text is required"],
      trim: true,
      maxlength: 300,
    },
    isCorrect: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: [true, "Question text is required"],
      trim: true,
      minlength: 5,
      maxlength: 2000,
    },

    options: {
      type: [optionSchema],
      validate: {
        validator: function (val) {
          return val.length >= 2;
        },
        message: "Each question must have at least 2 options",
      },
    },

    marks: {
      type: Number,
      default: 1,
      min: [1, "Marks must be at least 1"],
    },

    explanation: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2000,
    },
  },
);

const quizSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course ID is required"],
    },

    lecture: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lecture",
      default: null, // optional
    },

    title: {
      type: String,
      required: [true, "Quiz title is required"],
      trim: true,
      minlength: 3,
      maxlength: 200,
    },

    passingScore: {
      type: Number,
      default: 60,
      min: [0, "Passing score cannot be less than 0"],
      max: [100, "Passing score cannot be greater than 100"],
    },

    questions: {
      type: [questionSchema],
      default: [],
      validate: {
        validator: function (val) {
          return val.length > 0;
        },
        message: "Quiz must have at least 1 question",
      },
    },

    timeLimit: {
      type: Number,
      default: 0,
      min: [0, "Time limit cannot be negative"],
    },
  },
  { timestamps: true }
);

// One quiz per lecture (optional) OR per course
quizSchema.index({ course: 1, lecture: 1 });

const Quiz = mongoose.models.Quiz || mongoose.model("Quiz", quizSchema);

module.exports = Quiz;