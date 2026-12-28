const Student = require("../models/student.js");
const Course = require("../models/Course.js");
const LabAssignment = require("../models/LabAssignment");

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

    const courses = await Course.find({
      isActive: true,
      track: {
        $in: ["ALL", student.assignedTrack]
      }
    });

    return res.status(200).json({
      success: true,
      count: courses.length,
      data: courses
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
      isLab: true,
      isActive: true,
      track: {
        $in: ["ALL", student.assignedTrack]
      }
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

module.exports = {
  getStudent,
  getStudentCourses,
  getStudentLabAssignments
};
