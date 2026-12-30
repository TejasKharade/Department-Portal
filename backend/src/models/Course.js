import mongoose from "mongoose";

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
    // Set on an MDM tutorial to the code of its parent subject.
    mdmSubjectCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: null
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

<<<<<<< HEAD
export default mongoose.model("Course", courseSchema);
=======
module.exports = mongoose.model("Course", courseSchema);
>>>>>>> origin/main
