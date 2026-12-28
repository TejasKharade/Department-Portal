const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    prn: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      match: /^F24AD\d{3}$/
    },

    rollNo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: /^341\d{2}$/
    },

    assignedTrack: {
      type: String,
      required: true,
      enum: ["FDE_BDF", "IRT_3DV"]
    },

    passwordHash: {
      type: String,
      required: true,
      select: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Student", studentSchema);