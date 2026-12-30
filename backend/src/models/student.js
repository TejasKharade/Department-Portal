import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      default: null,
      set: (value) => value?.trim() || null,
      select: false
    },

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

    assignedMdmCourseCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: null
    },

    batch: {
      type: String,
      trim: true,
      uppercase: true,
      enum: ["K", "L", "M", "N"]
    },

    passwordHash: {
      type: String,
      required: true,
      select: false
    }
  },
  { timestamps: true }
);

<<<<<<< HEAD
export default mongoose.model("Student", studentSchema);
=======
studentSchema.index({ email: 1 }, {
  unique: true,
  partialFilterExpression: { email: { $type: "string" } }
});

module.exports = mongoose.model("Student", studentSchema);
>>>>>>> origin/main
