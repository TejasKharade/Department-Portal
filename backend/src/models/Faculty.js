import mongoose from "mongoose";

const facultySchema = new mongoose.Schema(
  {
    facultyId: {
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

    isActive: {
      type: Boolean,
      default: true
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
export default mongoose.model("Faculty", facultySchema);
=======
facultySchema.index({ email: 1 }, {
  unique: true,
  partialFilterExpression: { email: { $type: "string" } }
});

module.exports = mongoose.model("Faculty", facultySchema);
>>>>>>> origin/main
