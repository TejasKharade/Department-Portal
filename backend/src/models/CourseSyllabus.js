const mongoose = require("mongoose");

const moduleSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  hours: { type: Number, min: 0 },
  description: { type: String, required: true, trim: true }
});

const courseSyllabusSchema = new mongoose.Schema({
  courseCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
  modules: { type: [moduleSchema], default: [] }
}, { timestamps: true });

module.exports = mongoose.model("CourseSyllabus", courseSyllabusSchema);
