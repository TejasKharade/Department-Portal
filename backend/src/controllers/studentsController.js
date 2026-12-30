<<<<<<< HEAD
import Student from "../models/student.js";
import Course from "../models/Course.js";
import LabAssignment from "../models/LabAssignment.js";
=======
const Student = require("../models/student.js");
const Course = require("../models/Course.js");
const LabAssignment = require("../models/LabAssignment");
const CourseSyllabus = require("../models/CourseSyllabus");
const { studentCourseFilter } = require("../utils/studentCourseAccess");
>>>>>>> origin/main

async function getStudent(req, res, next) {
  try {
    const prn = req.params.prn.toUpperCase();

    const student = await Student.findOne({ prn });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: student
    });
  } catch (error) {
    next(error);
  }
}

async function getStudentCourses(req, res, next) {
  try {
    const prn = req.params.prn.toUpperCase();

    const student = await Student.findOne({ prn });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    const courses = await Course.find(studentCourseFilter(student));
    const syllabi = await CourseSyllabus.find({
      courseCode: { $in: courses.map((course) => course.code) },
      "modules.0": { $exists: true }
    }).select("courseCode").lean();
    const syllabusCodes = new Set(syllabi.map((item) => item.courseCode));

    return res.status(200).json({
      success: true,
      count: courses.length,
      data: courses.map((course) => ({
        ...course.toObject(),
        hasSyllabus: course.isLab || syllabusCodes.has(course.code)
      }))
    });
  } catch (error) {
    next(error);
  }
}

async function getStudentLabAssignments(req, res, next) {
  try {
    const prn = req.params.prn.toUpperCase();

    const student = await Student.findOne({ prn });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    const labCourses = await Course.find({
      ...studentCourseFilter(student),
      isLab: true
    });

    const labCourseCodes = labCourses.map((course) => course.code);

    const assignments = await LabAssignment.find({
      courseCode: {
        $in: labCourseCodes
      },
      track: {
        $in: ["ALL", student.assignedTrack]
      },
      isPublished: true,
      isActive: true
    });

    return res.status(200).json({
      success: true,
      count: assignments.length,
      data: assignments
    });
  } catch (error) {
    next(error);
  }
}

<<<<<<< HEAD
export {
=======
async function getStudentCourseSyllabus(req, res, next) {
  try {
    const student = await Student.findOne({ prn: req.params.prn.toUpperCase() });
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }
    const course = await Course.findOne({
      ...studentCourseFilter(student),
      code: req.params.courseCode.toUpperCase()
    }).select("code name displayAbbr isLab mdmSubjectCode");
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }
    if (!course.isLab) {
      const syllabus = await CourseSyllabus.findOne({ courseCode: course.code }).lean();
      return res.json({
        success: true,
        data: {
          course,
          sections: syllabus?.modules?.length
            ? [{ key: "modules", title: "Course modules", entries: syllabus.modules }]
            : []
        }
      });
    }

    // The syllabus is available even before faculty publish individual assignments.
    const entries = await LabAssignment.find({
      courseCode: course.code,
      track: { $in: ["ALL", student.assignedTrack] },
      isActive: true
    }).select("title description part track").lean();
    const electives = await Course.find({
      track: student.assignedTrack, category: { $in: ["PE_II", "PE_III"] }, isActive: true
    }).select("name category").lean();
    const groups = new Map();
    for (const entry of entries) {
      const key = `${entry.track}|${entry.part || ""}`;
      if (!groups.has(key)) {
        const elective = entry.part && electives.find((item) => item.category === entry.part);
        groups.set(key, {
          key,
          title: entry.part
            ? `${entry.part.replace("_", "-")}${elective ? ` · ${elective.name}` : ""}`
            : course.mdmSubjectCode ? "Tutorial syllabus" : "Lab syllabus",
          entries: []
        });
      }
      groups.get(key).entries.push({
        _id: entry._id, title: entry.title, description: entry.description
      });
    }
    const sections = [...groups.values()].sort((a, b) => a.key.localeCompare(b.key));
    for (const section of sections) {
      section.entries.sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
    }
    return res.json({ success: true, data: { course, sections } });
  } catch (error) {
    next(error);
  }
}

module.exports = {
>>>>>>> origin/main
  getStudent,
  getStudentCourses,
  getStudentLabAssignments,
  getStudentCourseSyllabus
};
