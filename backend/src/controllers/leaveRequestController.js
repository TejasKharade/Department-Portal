import mongoose from "mongoose";
import fs from "fs/promises";
import Student from "../models/student.js";
import Faculty from "../models/Faculty.js";
import LeaveRequest from "../models/LeaveRequest.js";
import { uploadLimitResponse } from "../middleware/uploadLimits.js";
import { buildLeaveRequestPdf } from "../services/leaveRequestPdf.js";

async function findRequestStudent(req, res) {
  const student = await Student.findOne({
    prn: req.params.prn.toUpperCase()
  });

  if (!student) {
    res.status(404).json({
      success: false,
      message: "Student not found"
    });
    return null;
  }

  if (student._id.toString() !== req.user.id) {
    res.status(403).json({
      success: false,
      message: "You can access only your own leave requests"
    });
    return null;
  }

  return student;
}

// Save the edited request and its matching PDF together. The version check
// prevents concurrent edits or a faculty review from being overwritten.
async function savePendingRequestWithPdf(request, student) {
  const faculty = await Faculty.findById(request.assignedFaculty);
  if (!faculty) {
    const error = new Error("Assigned faculty member not found");
    error.status = 404;
    throw error;
  }

  await request.validate();
  const data = await buildLeaveRequestPdf({
    request,
    student,
    faculty,
    proofFiles: request.proofFiles
  });
  const version = request.__v;

  return LeaveRequest.findOneAndUpdate(
    {
      _id: request._id,
      student: student._id,
      status: "PENDING",
      __v: version === undefined ? { $exists: false } : version
    },
    {
      $set: {
        startDate: request.startDate,
        endDate: request.endDate,
        reason: request.reason,
        proofFiles: request.proofFiles.toObject(),
        requestPdf: {
          data,
          contentType: "application/pdf",
          fileName: `leave-request-${request._id}.pdf`
        }
      },
      $inc: { __v: 1 }
    },
    { new: true, runValidators: true }
  );
}

function requestChanged(res) {
  return res.status(409).json({
    success: false,
    message: "The request changed. Refresh and try again."
  });
}

// Create leave request
// Keep your existing imports (mongoose, fs/promises, Faculty, LeaveRequest, findRequestStudent).
async function createLeaveRequest(req, res, next) {
  const uploads = Array.isArray(req.files) ? req.files : [];
  let saved = false;

  try {
    const { startDate, endDate, reason, facultyId } = req.body || {};

    const student = await findRequestStudent(req, res);
    if (!student) return;

    if (!mongoose.isValidObjectId(facultyId)) {
      return res.status(400).json({ success: false, message: "A valid faculty ID is required" });
    }

    const faculty = await Faculty.findOne({ _id: facultyId, isActive: true });
    if (!faculty) {
      return res.status(404).json({ success: false, message: "Active faculty member not found" });
    }

    const proofFiles = uploads.map((file) => ({
      fileName: file.originalname,
      filePath: file.path,
      fileType: file.mimetype,
      fileSize: file.size
    }));

    // Build the document first so we have an _id and validated data for the PDF.
    const request = new LeaveRequest({
      student: student._id,
      assignedFaculty: faculty._id,
      startDate,
      endDate,
      reason,
      proofFiles,
      status: "PENDING"
    });
    await request.validate();

    const pdf = await buildLeaveRequestPdf({ request, student, faculty, proofFiles });
    request.requestPdf = {
      data: pdf,
      contentType: "application/pdf",
      fileName: `leave-request-${request._id}.pdf`
    };

    await request.save(); // request and PDF are saved in one write
    saved = true;

    const data = request.toObject();
    delete data.requestPdf; // don't send the binary back in JSON

    return res.status(201).json({ success: true, message: "Leave request sent to faculty", data });
  } catch (error) {
    next(error);
  } finally {
    if (!saved) {
      for (const file of uploads) {
        await fs.unlink(file.path).catch((error) => {
          console.error("Proof upload cleanup failed:", error.message);
        });
      }
    }
  }
}

// View a student's leave requests
async function getStudentLeaveRequests(req, res, next) {
  try {
    const student = await findRequestStudent(req, res);

    if (!student) return;

    const requests = await LeaveRequest.find({
      student: student._id
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests
    });
  } catch (error) {
    next(error);
  }
}

// Update a pending leave request
async function updateLeaveRequest(req, res, next) {
  try {
    const { requestId } = req.params;

    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID"
      });
    }

    const student = await findRequestStudent(req, res);

    if (!student) return;

    const request = await LeaveRequest.findOne({
      _id: requestId,
      student: student._id,
      status: "PENDING"
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pending leave request not found for this student"
      });
    }

    const { startDate, endDate, reason } = req.body || {};

    if (startDate !== undefined) request.startDate = startDate;
    if (endDate !== undefined) request.endDate = endDate;
    if (reason !== undefined) request.reason = reason;

    const updated = await savePendingRequestWithPdf(request, student);
    if (!updated) return requestChanged(res);

    return res.status(200).json({
      success: true,
      message: "Leave request updated",
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

// Add proof files to a student's pending leave request
async function addLeaveProofFiles(req, res, next) {
  const uploads = Array.isArray(req.files) ? req.files : [];
  let saved = false;

  try {
    const { requestId } = req.params;

    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID"
      });
    }

    const student = await findRequestStudent(req, res);
    if (!student) return;

    const request = await LeaveRequest.findOne({
      _id: requestId,
      student: student._id,
      status: "PENDING"
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pending leave request not found for this student"
      });
    }

    if (uploads.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Upload at least one proof file"
      });
    }

    if (request.proofFiles.length + uploads.length > 5) {
      return uploadLimitResponse(res, "A leave request can contain a maximum of 5 proof files.");
    }

    request.proofFiles.push(...uploads.map((file) => ({
      fileName: file.originalname,
      filePath: file.path,
      fileType: file.mimetype,
      fileSize: file.size
    })));
    const updated = await savePendingRequestWithPdf(request, student);
    if (!updated) return requestChanged(res);
    saved = true;

    return res.status(200).json({
      success: true,
      message: "Proof files added successfully",
      data: updated
    });
  } catch (error) {
    next(error);
  } finally {
    if (!saved) {
      for (const file of uploads) {
        await fs.unlink(file.path).catch((error) => {
          console.error("Proof upload cleanup failed:", error.message);
        });
      }
    }
  }
}

// Remove one proof file from a student's pending leave request
async function removeLeaveProofFile(req, res, next) {
  try {
    const { requestId, fileId } = req.params;

    if (
      !mongoose.isValidObjectId(requestId) ||
      !mongoose.isValidObjectId(fileId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid request or file ID"
      });
    }

    const student = await findRequestStudent(req, res);
    if (!student) return;

    const request = await LeaveRequest.findOne({
      _id: requestId,
      student: student._id,
      status: "PENDING"
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pending leave request not found for this student"
      });
    }

    const proofFile = request.proofFiles.id(fileId);

    if (!proofFile) {
      return res.status(404).json({
        success: false,
        message: "Proof file not found"
      });
    }

    const filePath = proofFile.filePath;
    proofFile.deleteOne();
    const updated = await savePendingRequestWithPdf(request, student);
    if (!updated) return requestChanged(res);

    await fs.unlink(filePath).catch((error) => {
      console.error("Proof file cleanup failed:", error.message);
    });

    return res.status(200).json({
      success: true,
      message: "Proof file removed successfully",
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

// Delete a pending leave request
async function deleteLeaveRequest(req, res, next) {
  try {
    const { requestId } = req.params;

    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID"
      });
    }

    const student = await findRequestStudent(req, res);

    if (!student) return;

    const request = await LeaveRequest.findOneAndDelete({
      _id: requestId,
      student: student._id,
      status: "PENDING"
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pending leave request not found for this student"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Leave request deleted"
    });
  } catch (error) {
    next(error);
  }
}

// View requests awaiting review
async function getPendingLeaveRequests(req, res, next) {
  try {
    const requests = await LeaveRequest.find({
      assignedFaculty: req.user.id,
      status: "PENDING"
    })
      .populate("student", "name prn rollNo assignedTrack batch")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests
    });
  } catch (error) {
    next(error);
  }
}

// Record approval or rejection
async function reviewLeaveRequest(req, res, next) {
  try {
    const { requestId } = req.params;
    const { status, remarks } = req.body || {};

    if (!mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID"
      });
    }

    // Set by authentication middleware after verifying the faculty login.
    const facultyId = req.user?.id;

    if (!facultyId || req.user.role !== "faculty") {
      return res.status(403).json({
        success: false,
        message: "Faculty access required"
      });
    }

    if (!mongoose.isValidObjectId(facultyId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid authenticated faculty"
      });
    }

    if (!["APPROVED", "REJECTED"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be APPROVED or REJECTED"
      });
    }

    const faculty = await Faculty.findById(facultyId);

    if (!faculty || !faculty.isActive) {
      return res.status(403).json({
        success: false,
        message: "Active faculty account required"
      });
    }

    const request = await LeaveRequest.findOneAndUpdate(
      {
        _id: requestId,
        assignedFaculty: faculty._id,
        status: "PENDING"
      },
      {
        status,
        reviewedBy: faculty._id,
        reviewRemarks: remarks || "",
        reviewedAt: new Date()
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Pending leave request not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: `Leave request ${status.toLowerCase()}`,
      data: request
    });
  } catch (error) {
    next(error);
  }
}

async function downloadLeaveProof(req, res, next) {
  try {
    const { requestId, fileId } = req.params;

    if (
      !mongoose.isValidObjectId(requestId) ||
      !mongoose.isValidObjectId(fileId) ||
      !mongoose.isValidObjectId(req.user.id)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid request, file, or user ID"
      });
    }

    let accessFilter;

    if (req.user.role === "student") {
      accessFilter = {
        _id: requestId,
        student: req.user.id
      };
    } else if (req.user.role === "faculty") {
      accessFilter = {
        _id: requestId,
        assignedFaculty: req.user.id
      };
    } else {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    const request = await LeaveRequest.findOne(accessFilter);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found"
      });
    }

    const proofFile = request.proofFiles.id(fileId);

    if (!proofFile) {
      return res.status(404).json({
        success: false,
        message: "Proof file not found"
      });
    }

    return res.download(
      proofFile.filePath,
      proofFile.fileName,
      (error) => {
        if (!error) return;

        if (error.code === "ENOENT" && !res.headersSent) {
          return res.status(404).json({
            success: false,
            message: "Proof file is missing from storage"
          });
        }

        return next(error);
      }
    );
  } catch (error) {
    next(error);
  }
}

export {
  createLeaveRequest,
  getStudentLeaveRequests,
  updateLeaveRequest,
  addLeaveProofFiles,
  removeLeaveProofFile,
  deleteLeaveRequest,
  getPendingLeaveRequests,
  reviewLeaveRequest,
  downloadLeaveProof
};
