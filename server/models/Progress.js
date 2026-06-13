const mongoose = require("mongoose");

const progressSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student ID is required"],
    },

    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course ID is required"],
    },

    completedLectures: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "Lecture",
      default: [],
    },

    lastWatchedLecture: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lecture",
      default: null,
    },

    completionPercentage: {
      type: Number,
      default: 0,
      min: [0, "Completion percentage cannot be less than 0"],
      max: [100, "Completion percentage cannot be greater than 100"],
    },

    isCompleted: {
      type: Boolean,
      default: false,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// One progress record per student per course
progressSchema.index({ student: 1, course: 1 }, { unique: true });

const Progress =
  mongoose.models.Progress || mongoose.model("Progress", progressSchema);

module.exports = Progress;