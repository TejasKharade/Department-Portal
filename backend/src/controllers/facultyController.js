<<<<<<< HEAD
import Faculty from "../models/Faculty.js";
import Course from "../models/Course.js";
import LabAssignment from "../models/LabAssignment.js";
import mongoose from "mongoose";
=======
const Faculty = require("../models/Faculty");
const Course = require("../models/Course");
const LabAssignment = require("../models/LabAssignment");
const mongoose = require("mongoose");
const { getLabDeadline } = require("../utils/labDeadline");
>>>>>>> origin/main

async function getAvailableFaculty(req, res, next) {
  try {
    const faculty = await Faculty.find({
      isActive: true
    })
      .select("facultyId name")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      count: faculty.length,
      data: faculty
    });
  } catch (error) {
    next(error);
  }
}

async function getFacultyCourses(req, res, next) {
  try {
    const courses = await Course.find({ isActive: true })
      .select("code name displayAbbr category isLab track mdmSubjectCode")
      .sort({ code: 1 });

    return res.status(200).json({
      success: true,
      count: courses.length,
      data: courses
    });
  } catch (error) {
    next(error);
  }
}

async function getFacultyLabAssignments(req, res, next) {
  try {
    const assignments = await LabAssignment.find({ isActive: true }).sort({
      courseCode: 1,
      part: 1,
      title: 1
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

async function updateFacultyLabAssignment(req, res, next) {
  try {
    const { assignmentId } = req.params;

    if (!mongoose.isValidObjectId(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lab assignment ID"
      });
    }

    const faculty = await Faculty.findOne({
      _id: req.user.id,
      isActive: true
    });

    if (!faculty) {
      return res.status(403).json({
        success: false,
        message: "Active faculty account required"
      });
    }

    const assignment = await LabAssignment.findOne({
      _id: assignmentId,
      isActive: true
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Lab assignment not found"
      });
    }

    const { dueDate, isPublished } = req.body || {};

    if (Object.hasOwn(req.body || {}, "dueDate")) {
      if (dueDate === null || dueDate === "") {
        assignment.dueDate = null;
      } else {
        const parsedDueDate = getLabDeadline(dueDate);
        if (!parsedDueDate) {
          return res.status(400).json({
            success: false,
            message: "Provide a valid due date or leave it blank"
          });
        }
        assignment.dueDate = parsedDueDate;
      }
    }

    if (isPublished !== undefined) {
      if (typeof isPublished !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isPublished must be true or false"
        });
      }
      assignment.isPublished = isPublished;
    }

    if (dueDate === undefined && isPublished === undefined) {
      return res.status(400).json({
        success: false,
        message: "Provide a due date or publication status to update"
      });
    }

    await assignment.save();

    return res.status(200).json({
      success: true,
      message: assignment.isPublished
        ? "Lab assignment posted to students"
        : "Lab assignment updated",
      data: assignment
    });
  } catch (error) {
    next(error);
  }
}

export {
  getAvailableFaculty,
  getFacultyCourses,
  getFacultyLabAssignments,
  updateFacultyLabAssignment
};
