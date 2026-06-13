const mongoose = require("mongoose");

const certificateSchema = new mongoose.Schema(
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

    certificateUrl: {
      type: String,
      trim: true,
      default: "",
    },

    certificateId: {
      type: String,
      unique: true,
      required: [true, "Certificate ID is required"],
      trim: true,
    },

    issuedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// One certificate per student per course
certificateSchema.index({ student: 1, course: 1 }, { unique: true });

const Certificate =
  mongoose.models.Certificate ||
  mongoose.model("Certificate", certificateSchema);

module.exports = Certificate;