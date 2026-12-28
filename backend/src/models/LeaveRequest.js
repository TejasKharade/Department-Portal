const mongoose = require("mongoose");

const proofFileSchema = new mongoose.Schema({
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

const leaveRequestSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    },

    startDate: {
      type: Date,
      required: true
    },

    endDate: {
      type: Date,
      required: true,
      validate: {
        validator: function (value) {
          return !this.startDate || value >= this.startDate;
        },
        message: "End date must be on or after the start date."
      }
    },

    reason: {
      type: String,
      required: true,
      trim: true
    },

    proofFiles: {
      type: [proofFileSchema],
      default: []
    },

    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING"
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      default: null
    },

    reviewRemarks: {
      type: String,
      trim: true,
      default: ""
    },

    reviewedAt: {
      type: Date,
      default: null
    },

    assignedFaculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      required: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "LeaveRequest",
  leaveRequestSchema
);