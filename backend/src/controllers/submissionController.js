import mongoose from "mongoose";
import fs from "fs/promises";

<<<<<<< HEAD
import Student from "../models/student.js";
import LabAssignment from "../models/LabAssignment.js";
import Submission from "../models/Submission.js";
=======
const Student = require("../models/student");
const Faculty = require("../models/Faculty");
const Course = require("../models/Course");
const { studentCourseFilter } = require("../utils/studentCourseAccess");
const LabAssignment = require("../models/LabAssignment");
const Submission = require("../models/Submission");
const { uploadLimitResponse } = require("../middleware/uploadLimits");
const { getLabDeadline } = require("../utils/labDeadline");
>>>>>>> origin/main

// Delete stored files
async function removeFiles(paths) {
  for (const path of paths) {
    try {
      await fs.unlink(path);
    } catch (error) {
      console.error("File cleanup failed:", error.message);
    }
  }
}

// Convert uploaded file information into submission fields
function getFileDetails(files) {
  return files.map((file) => ({
    fileName: file.originalname,
    filePath: file.path,
    fileType: file.mimetype,
    fileSize: file.size
  }));
}

// Determine whether a submission is late
function getSubmissionStatus(assignment, submittedAt) {
  const deadline = getLabDeadline(assignment.dueDate);
  if (
    deadline &&
    submittedAt.getTime() > deadline.getTime()
  ) {
    return "LATE";
  }

  return "SUBMITTED";
}

// Find an existing submission
async function findEditableSubmission(req, res) {
  const prn = req.params.prn.toUpperCase();
  const { submissionId } = req.params;

  if (!mongoose.isValidObjectId(submissionId)) {
    res.status(400).json({
      success: false,
      message: "Invalid submission ID"
    });

    return null;
  }

  const student = await Student.findOne({ prn });

  if (!student) {
    res.status(404).json({
      success: false,
      message: "Student not found"
    });

    return null;
  }

  const submission = await Submission.findOne({
    _id: submissionId,
    student: student._id
  }).populate("labAssignment");

  if (!submission || !submission.labAssignment) {
    res.status(404).json({
      success: false,
      message: "Submission not found"
    });

    return null;
  }

  if (!submission.labAssignment.isActive) {
    res.status(400).json({
      success: false,
      message: "Assignment is inactive"
    });

    return null;
  }

  return submission;
}

// 1. Create a submission
async function submitAssignment(req, res, next) {
  const uploadedFiles = Array.isArray(req.files)
    ? req.files
    : [];

  let saved = false;

  try {
    const prn = req.params.prn.toUpperCase();
    const { assignmentId } = req.params;

    if (!mongoose.isValidObjectId(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID"
      });
    }

    if (uploadedFiles.length < 1 || uploadedFiles.length > 10) {
      return res.status(400).json({
        success: false,
        message: "Upload between 1 and 10 files"
      });
    }

    const student = await Student.findOne({ prn });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    const assignment = await LabAssignment.findById(assignmentId);

    if (!assignment || !assignment.isActive) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found"
      });
    }

    const course = await Course.findOne({
      ...studentCourseFilter(student),
      code: assignment.courseCode,
      isLab: true
    }).select("_id");
    if (!course || !assignment.isPublished ||
        !["ALL", student.assignedTrack].includes(assignment.track)) {
      return res.status(404).json({ success: false, message: "Assignment not found" });
    }

    const existingSubmission = await Submission.findOne({
      student: student._id,
      labAssignment: assignment._id
    });

    if (existingSubmission) {
      return res.status(409).json({
        success: false,
        message: "Submission already exists. Add files to it instead."
      });
    }

    const submittedAt = new Date();

    const submission = new Submission({
      student: student._id,
      labAssignment: assignment._id,
      files: getFileDetails(uploadedFiles),
      status: getSubmissionStatus(assignment, submittedAt),
      submittedAt
    });

    await submission.save();
    saved = true;

    return res.status(201).json({
      success: true,
      message: "Submission created",
      data: submission
    });
  } catch (error) {
    next(error);
  } finally {
    if (!saved) {
      await removeFiles(uploadedFiles.map((file) => file.path));
    }
  }
}

// 2. Get a student's submissions
async function getStudentSubmissions(req, res, next) {
  try {
    const prn = req.params.prn.toUpperCase();

    const student = await Student.findOne({ prn });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    const submissions = await Submission.find({
      student: student._id
    }).populate("labAssignment");

    return res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions
    });
  } catch (error) {
    next(error);
  }
}

// 3. Add files to an existing submission
async function addSubmissionFiles(req, res, next) {
  const uploadedFiles = Array.isArray(req.files)
    ? req.files
    : [];

  let saved = false;

  try {
    const submission = await findEditableSubmission(req, res);

    if (!submission) return;

    if (uploadedFiles.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Upload at least one file"
      });
    }

    const totalFiles =
      submission.files.length + uploadedFiles.length;

    if (totalFiles > 10) return uploadLimitResponse(res, "A submission can contain a maximum of 10 files.");

    const submittedAt = new Date();
    const updated = await Submission.findOneAndUpdate({
      _id: submission._id,
      student: submission.student,
      $expr: { $lte: [{ $size: "$files" }, 10 - uploadedFiles.length] }
    }, {
      $push: { files: { $each: getFileDetails(uploadedFiles) } },
      $set: { submittedAt, status: getSubmissionStatus(submission.labAssignment, submittedAt) }
    }, { new: true, runValidators: true }).populate("labAssignment");
    if (!updated) return uploadLimitResponse(res, "A submission can contain a maximum of 10 files.");
    saved = true;

    return res.status(200).json({
      success: true,
      message: "Files added successfully",
      data: updated
    });
  } catch (error) {
    next(error);
  } finally {
    if (!saved) {
      await removeFiles(uploadedFiles.map((file) => file.path));
    }
  }
}

// Download a file belonging to the signed-in student's submission.
async function downloadSubmissionFile(req, res, next) {
  try {
    const { submissionId, fileId } = req.params;
    if (!mongoose.isValidObjectId(submissionId) || !mongoose.isValidObjectId(fileId)) {
      return res.status(400).json({ success: false, message: "Invalid submission or file ID" });
    }

    const submission = await Submission.findOne({
      _id: submissionId,
      student: req.student._id
    });
    const file = submission?.files.id(fileId);
    if (!file) {
      return res.status(404).json({ success: false, message: "Submission file not found" });
    }

    return res.download(file.filePath, file.fileName, (error) => {
      if (!error) return;
      if (error.code === "ENOENT" && !res.headersSent) {
        return res.status(404).json({ success: false, message: "File is missing from storage" });
      }
      return next(error);
    });
  } catch (error) {
    next(error);
  }
}

// 4. Remove an individual file
async function removeSubmissionFile(req, res, next) {
  try {
    const { fileId } = req.params;

    if (!mongoose.isValidObjectId(fileId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid file ID"
      });
    }

    const submission = await findEditableSubmission(req, res);

    if (!submission) return;

    const file = submission.files.id(fileId);

    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found"
      });
    }

    const filePath = file.filePath;

    // Delete the submission if its last file is removed
    if (submission.files.length === 1) {
      await submission.deleteOne();

      await removeFiles([filePath]);

      return res.status(200).json({
        success: true,
        message: "Final file removed. Submission deleted."
      });
    }

    // Remove only the selected file
    file.deleteOne();

    const submittedAt = new Date();

    submission.submittedAt = submittedAt;
    submission.status = getSubmissionStatus(
      submission.labAssignment,
      submittedAt
    );

    await submission.save();

    await removeFiles([filePath]);

    return res.status(200).json({
      success: true,
      message: "File removed successfully",
      data: submission
    });
  } catch (error) {
    next(error);
  }
}

<<<<<<< HEAD
export {
=======
// Faculty can inspect submissions for one experiment and one batch at a time.
async function getFacultyAssignmentSubmissions(req, res, next) {
  try {
    const { assignmentId } = req.params;
    const batch = typeof req.query.batch === "string"
      ? req.query.batch.trim().toUpperCase()
      : "";
    if (!mongoose.isValidObjectId(assignmentId) || !["K", "L", "M", "N"].includes(batch)) {
      return res.status(400).json({
        success: false, message: "Provide a valid assignment ID and batch (K, L, M or N)"
      });
    }
    const faculty = await Faculty.findOne({ _id: req.user.id, isActive: true }).select("_id");
    if (!faculty) {
      return res.status(403).json({ success: false, message: "Active faculty account required" });
    }
    const assignment = await LabAssignment.findById(assignmentId)
      .select("title courseCode part track dueDate isPublished isActive");
    if (!assignment) {
      return res.status(404).json({ success: false, message: "Lab assignment not found" });
    }
    const course = await Course.findOne({
      code: assignment.courseCode, isLab: true, isActive: true
    }).select("track mdmSubjectCode");
    const eligibleTracks = ["FDE_BDF", "IRT_3DV"].filter((track) =>
      course && ["ALL", track].includes(course.track) &&
      ["ALL", track].includes(assignment.track) && assignment.isActive
    );
    const students = await Student.find({
      batch,
      assignedTrack: { $in: eligibleTracks },
      ...(course?.mdmSubjectCode ? { assignedMdmCourseCode: course.mdmSubjectCode } : {})
    })
      .select("name prn rollNo batch assignedTrack assignedMdmCourseCode")
      .sort({ rollNo: 1 });
    const submissions = await Submission.find({
      labAssignment: assignmentId,
      student: { $in: students.map((student) => student._id) }
    });
    const byStudent = new Map(submissions.map((item) => [item.student.toString(), item]));
    const now = Date.now();
    const deadline = getLabDeadline(assignment.dueDate);
    const overdue = Boolean(deadline && deadline.getTime() < now);
    const data = students.flatMap((student) => {
      const item = byStudent.get(student._id.toString());
      if (!item) {
        // Unpublished work is not pending for students.
        if (!assignment.isPublished) return [];
        return [{
          _id: null, student, status: "PENDING", overdue,
          submittedAt: null, files: []
        }];
      }
      return [{
        _id: item._id,
        student,
        status: item.status,
        overdue: false,
        submittedAt: item.submittedAt,
        files: item.files.map((file) => ({
          _id: file._id,
          fileName: file.fileName,
          fileType: file.fileType,
          fileSize: file.fileSize
        }))
      }];
    });
    const counts = {
      submitted: data.filter((item) => item.status === "SUBMITTED").length,
      late: data.filter((item) => item.status === "LATE").length,
      pending: data.filter((item) => item.status === "PENDING").length,
      overdue: data.filter((item) => item.overdue).length
    };
    return res.json({ success: true, data, assignment, batch, counts, count: data.length });
  } catch (error) {
    next(error);
  }
}

async function downloadFacultySubmissionFile(req, res, next) {
  try {
    const { submissionId, fileId } = req.params;
    if (!mongoose.isValidObjectId(submissionId) || !mongoose.isValidObjectId(fileId)) {
      return res.status(400).json({ success: false, message: "Invalid submission or file ID" });
    }
    const faculty = await Faculty.findOne({ _id: req.user.id, isActive: true }).select("_id");
    if (!faculty) {
      return res.status(403).json({ success: false, message: "Active faculty account required" });
    }
    const submission = await Submission.findById(submissionId);
    const file = submission?.files.id(fileId);
    if (!file) {
      return res.status(404).json({ success: false, message: "Submission file not found" });
    }
    return res.download(file.filePath, file.fileName, (error) => {
      if (!error) return;
      if (error.code === "ENOENT" && !res.headersSent) {
        return res.status(404).json({ success: false, message: "File is missing from storage" });
      }
      next(error);
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getFacultyAssignmentSubmissions,
  downloadFacultySubmissionFile,
>>>>>>> origin/main
  submitAssignment,
  getStudentSubmissions,
  addSubmissionFiles,
  downloadSubmissionFile,
  removeSubmissionFile
};
