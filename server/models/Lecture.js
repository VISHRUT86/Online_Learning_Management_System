const mongoose = require("mongoose");

const resourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Resource name is required"],
      trim: true,
      maxlength: 100,
    },
    url: {
      type: String,
      required: [true, "Resource URL is required"],
      trim: true,
    },
  },
  { _id: false } // no separate _id for each resource
);

const lectureSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course ID is required"],
    },

    title: {
      type: String,
      required: [true, "Lecture title is required"],
      trim: true,
      minlength: 3,
      maxlength: 150,
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2000,
    },

    videoUrl: {
      type: String,
      required: [true, "Video URL is required"],
      trim: true,
    },

    publicId: {
      type: String,
      required: [true, "Cloudinary publicId is required"],
      trim: true,
    },

    duration: {
      type: Number,
      default: 0,
      min: [0, "Duration cannot be negative"],
    },

    order: {
      type: Number,
      required: [true, "Lecture order is required"],
      min: [1, "Order must be at least 1"],
    },

    isFreePreview: {
      type: Boolean,
      default: false,
    },

    resources: {
      type: [resourceSchema],
      default: [],
    },
  },
  { timestamps: true }
);

// Index for faster lecture sorting inside a course
lectureSchema.index({ course: 1, order: 1 }, { unique: true });

const Lecture = mongoose.models.Lecture || mongoose.model("Lecture", lectureSchema);

module.exports = Lecture;