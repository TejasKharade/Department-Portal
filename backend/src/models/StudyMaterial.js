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

const studyMaterialSchema = new mongoose.Schema(
  {
    courseCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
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

    files: {
        type: [fileSchema],
        default: []
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Faculty",
      required: true
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "StudyMaterial",
  studyMaterialSchema
);