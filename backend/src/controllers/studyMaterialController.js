<<<<<<< HEAD
import Student from "../models/student.js";
import Course from "../models/Course.js";
import StudyMaterial from "../models/StudyMaterial.js";
import Faculty from "../models/Faculty.js";
import mongoose from "mongoose";
import fs from "fs/promises";
=======
const Student = require("../models/student");
const Course = require("../models/Course");
const StudyMaterial = require("../models/StudyMaterial");
const Faculty = require("../models/Faculty");
const mongoose = require("mongoose");
const fs = require("fs/promises");
const { studentCourseFilter } = require("../utils/studentCourseAccess");
>>>>>>> origin/main


// ********************* Utilities ****************************
// Create a study material record
async function createStudyMaterialRecord(details, facultyId, files) {
  const { courseCode, title, description } = details;

  return await StudyMaterial.create({
    courseCode,
    title,
    description,
    createdBy: facultyId,
    files
  });
}

// *************Req Handlers ****************************

// Retrieve study materials for a student
async function getStudentStudyMaterials(req, res, next) {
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

    const courseCodes = courses.map((course) => course.code);

    const materials = await StudyMaterial.find({
      courseCode: {
        $in: courseCodes
      },
      isActive: true
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: materials.length,
      data: materials
    });
  } catch (error) {
    next(error);
  }
}

async function createStudyMaterial(req, res, next) {
  const uploads = Array.isArray(req.files) ? req.files : [];
  let saved = false;

  try {
    const { courseCode, title, description } = req.body || {};
    const facultyId = req.user?.id;

    if (!courseCode || !title || !description) {
      return res.status(400).json({
        success: false,
        message: "Course code, title, and description are required"
      });
    }

    if (!Array.isArray(uploads) || uploads.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Upload at least one file"
      });
    }

    if (!mongoose.isValidObjectId(facultyId)) {
      return res.status(401).json({
        success: false,
        message: "Valid faculty login required"
      });
    }

    const course = await Course.findOne({
      code: courseCode.trim().toUpperCase(),
      isActive: true
    });

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    const faculty = await Faculty.findOne({
      _id: facultyId,
      isActive: true
    });

    if (!faculty) {
      return res.status(403).json({
        success: false,
        message: "Active faculty account required"
      });
    }

    const files = uploads.map((file) => ({
      fileName: file.originalname,
      filePath: file.path,
      fileType: file.mimetype,
      fileSize: file.size
    }));

    const material = await createStudyMaterialRecord(
      {
        courseCode: course.code,
        title,
        description
      },
      faculty._id,
      files
    );

    saved = true;

    return res.status(201).json({
      success: true,
      message: "Study material created",
      data: material
    });
  } catch (error) {
    next(error);
  } finally {
    if (!saved) {
      for (const file of uploads) {
        await fs.unlink(file.path).catch((error) => {
          console.error("Upload cleanup failed:", error.message);
        });
      }
    }
  }
}


async function addStudyMaterialFiles(req, res, next) {
  const uploads = Array.isArray(req.files) ? req.files : [];
  let saved = false;

  try {
    const { materialId } = req.params;

    if (!mongoose.isValidObjectId(materialId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid material ID"
      });
    }

    const material = await StudyMaterial.findOne({
      _id: materialId,
      createdBy: req.user.id,
      isActive: true
    });

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Study material not found"
      });
    }

    if (uploads.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Upload at least one file"
      });
    }

    const files = uploads.map((file) => ({
      fileName: file.originalname,
      filePath: file.path,
      fileType: file.mimetype,
      fileSize: file.size
    }));

    material.files.push(...files);

    await material.save();
    saved = true;

    return res.status(200).json({
      success: true,
      message: "Files added successfully",
      data: material
    });
  } catch (error) {
    next(error);
  } finally {
    if (!saved) {
      for (const file of uploads) {
        await fs.unlink(file.path).catch((error) => {
          console.error("Upload cleanup failed:", error.message);
        });
      }
    }
  }
}


async function deleteStudyMaterialFile(req, res, next) {
  try {
    const { materialId, fileId } = req.params;

    if (
      !mongoose.isValidObjectId(materialId) ||
      !mongoose.isValidObjectId(fileId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid material or file ID"
      });
    }

    const material = await StudyMaterial.findOne({
      _id: materialId,
      createdBy: req.user.id,
      isActive: true
    });

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Study material not found"
      });
    }

    const file = material.files.id(fileId);

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found"
      });
    }

    const filePath = file.filePath;

    file.deleteOne();

    await material.save();

    await fs.unlink(filePath).catch((error) => {
      console.error("File cleanup failed:", error.message);
    });

    return res.status(200).json({
      success: true,
      message: "File deleted successfully",
      data: material
    });
  } catch (error) {
    next(error);
  }
}

async function deleteStudyMaterial(req, res, next) {
  try {
    const { materialId } = req.params;

    if (!mongoose.isValidObjectId(materialId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid study material ID"
      });
    }

    const material = await StudyMaterial.findOne({
      _id: materialId,
      createdBy: req.user.id,
      isActive: true
    });

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Study material not found for this faculty member"
      });
    }

    const filePaths = material.files.map((file) => file.filePath);
    await material.deleteOne();

    for (const filePath of filePaths) {
      await fs.unlink(filePath).catch((error) => {
        console.error("Study material file cleanup failed:", error.message);
      });
    }

    return res.status(200).json({
      success: true,
      message: "Study material and its files deleted"
    });
  } catch (error) {
    next(error);
  }
}

async function getFacultyStudyMaterials(req, res, next) {
  try {
    const materials = await StudyMaterial.find({
      createdBy: req.user.id,
      isActive: true
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: materials.length,
      data: materials
    });
  } catch (error) {
    next(error);
  }
}

async function downloadStudyMaterialFile(req, res, next) {
  try {
    const { materialId, fileId } = req.params;

    if (
      !mongoose.isValidObjectId(materialId) ||
      !mongoose.isValidObjectId(fileId) ||
      !mongoose.isValidObjectId(req.user.id)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid material, file, or user ID"
      });
    }

    const material = await StudyMaterial.findOne({
      _id: materialId,
      isActive: true
    });

    if (!material) {
      return res.status(404).json({
        success: false,
        message: "Study material not found"
      });
    }

    if (req.user.role === "student") {
      const student = await Student.findById(req.user.id);

      if (!student) {
        return res.status(401).json({
          success: false,
          message: "Student account not found"
        });
      }

      const course = await Course.findOne({
        ...studentCourseFilter(student),
        code: material.courseCode
      });

      if (!course) {
        return res.status(404).json({
          success: false,
          message: "Study material not found"
        });
      }
    } else if (req.user.role === "faculty") {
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
    } else {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    const file = material.files.id(fileId);

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found"
      });
    }

    return res.download(file.filePath, file.fileName, (error) => {
      if (!error) return;

      if (error.code === "ENOENT" && !res.headersSent) {
        return res.status(404).json({
          success: false,
          message: "File is missing from storage"
        });
      }

      return next(error);
    });
  } catch (error) {
    next(error);
  }
}

export {
  getStudentStudyMaterials,
  createStudyMaterial,
  addStudyMaterialFiles,
  deleteStudyMaterialFile,
  deleteStudyMaterial,
  getFacultyStudyMaterials,
  downloadStudyMaterialFile
};
