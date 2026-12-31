import mongoose from "mongoose";

const achievementFileSchema = new mongoose.Schema({
  field: {
    type: String,
    required: true,
    trim: true
  },

  fileName: {
    type: String,
    required: true,
    trim: true
  },

  filePath: {
    type: String,
    required: true
  }
});

const achievementSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true
    },

    category: {
      type: String,
      required: true,
      trim: true
    },

    // Category-specific form answers (field name -> string value).
    // Serialized with flattenMaps in the route, so clients see a plain object.
    details: {
      type: Map,
      of: String,
      default: {}
    },

    files: {
      type: [achievementFileSchema],
      default: []
    },

    status: {
      type: String,
      enum: ["PENDING", "VERIFIED", "REJECTED"],
      default: "PENDING"
    },

    reviewRemarks: {
      type: String,
      trim: true,
      default: ""
    }
  },
  { timestamps: true }
);

achievementSchema.index({ student: 1, createdAt: -1 });

export default mongoose.model("Achievement", achievementSchema);
