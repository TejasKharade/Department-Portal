const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema({
  fileName: {
    type: String,
    required: true,
    trim: true
  },

  filePath: {
    type: String,
    required: true
  },

  fileType: {
    type: String,
    default: "application/octet-stream"
  },

  fileSize: {
    type: Number,
    required: true,
    min: 0
  }
});

const submissionSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    },

    labAssignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LabAssignment",
      required: true
    },

    files: {
      type: [fileSchema],
      required: true,
      validate: {
        validator: (files) =>
          Array.isArray(files) &&
          files.length >= 1 &&
          files.length <= 10,
        message: "A submission must contain between 1 and 10 files."
      }
    },

    status: {
        type: String,
        enum: ["SUBMITTED", "LATE"],
        default: "SUBMITTED"
    },

    submittedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

submissionSchema.index(
  { student: 1, labAssignment: 1 },
  { unique: true }
);

module.exports = mongoose.model("Submission", submissionSchema);