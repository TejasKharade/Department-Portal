const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    displayAbbr: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      required: true,
      enum: ["CORE", "PE_II", "PE_III", "LAB", "MDM", "OE"]
    },
    isLab: {
      type: Boolean,
      default: false
    },
    isActive: {
      type: Boolean,
      default: true
    },
    track: {
      type: String,
      enum: ["ALL", "FDE_BDF", "IRT_3DV", "NONE"],
      default: "NONE"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Course", courseSchema);