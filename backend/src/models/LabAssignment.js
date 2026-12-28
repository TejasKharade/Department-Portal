const mongoose = require("mongoose");

const labAssignmentSchema = new mongoose.Schema(
  {
    courseCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },

    track: {
      type: String,
      required: true,
      enum: ["ALL", "FDE_BDF", "IRT_3DV"]
    },

    part: {
      type: String,
      enum: ["PE_II", "PE_III", null],
      default: null
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true,
      trim: true
    },

    dueDate: {
      type: Date,
      default: null
    },

    isPublished: {
      type: Boolean,
      default: false
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("LabAssignment", labAssignmentSchema);
