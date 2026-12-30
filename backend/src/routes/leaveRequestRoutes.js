import express from "express";
import mongoose from "mongoose";
import LeaveRequest from "../models/LeaveRequest.js";
import { buildLeaveRequestPdf } from "../services/leaveRequestPdf.js";
import uploadProofFiles from "../middleware/leaveProofUpload.js";
import {
  requireAuth,
  requireRole
} from "../middleware/authMiddleware.js";

import {
  createLeaveRequest,
  getStudentLeaveRequests,
  updateLeaveRequest,
  addLeaveProofFiles,
  removeLeaveProofFile,
  deleteLeaveRequest,
  getPendingLeaveRequests,
  reviewLeaveRequest,
  downloadLeaveProof
} from "../controllers/leaveRequestController.js";

const router = express.Router();

// Student leave requests
router.post(
  "/students/:prn/leave-requests",
  requireAuth,
  requireRole("student"),
  uploadProofFiles,
  createLeaveRequest
);

router.get(
  "/students/:prn/leave-requests",
  requireAuth,
  requireRole("student"),
  getStudentLeaveRequests
);

router.patch(
  "/students/:prn/leave-requests/:requestId",
  requireAuth,
  requireRole("student"),
  updateLeaveRequest
);

router.post(
  "/students/:prn/leave-requests/:requestId/proof-files",
  requireAuth,
  requireRole("student"),
  uploadProofFiles,
  addLeaveProofFiles
);

router.delete(
  "/students/:prn/leave-requests/:requestId/proof-files/:fileId",
  requireAuth,
  requireRole("student"),
  removeLeaveProofFile
);

router.delete(
  "/students/:prn/leave-requests/:requestId",
  requireAuth,
  requireRole("student"),
  deleteLeaveRequest
);

router.get(
  "/faculty/leave-requests/pending",
  requireAuth,
  requireRole("faculty"),
  getPendingLeaveRequests
);

router.patch(
  "/faculty/leave-requests/:requestId/review",
  requireAuth,
  requireRole("faculty"),
  reviewLeaveRequest
);

router.get(
  "/leave-requests/:requestId/proof-files/:fileId",
  requireAuth,
  downloadLeaveProof
);

router.get("/leave-requests/:id/pdf", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(400);

    const request = await LeaveRequest.findById(req.params.id);
    if (!request) return res.sendStatus(404);

    const allowed = [request.student, request.assignedFaculty]
      .some((id) => String(id) === String(req.user.id));
    if (!allowed) return res.sendStatus(403);

    await request.populate(["student", "assignedFaculty"]);

    const pdf = await buildLeaveRequestPdf({
      request,
      student: request.student,
      faculty: request.assignedFaculty,
      proofFiles: request.proofFiles
    });
    const fileName = `leave-request-${request._id}.pdf`;

    await LeaveRequest.updateOne(
      {
        _id: request._id,
        __v: request.__v === undefined ? { $exists: false } : request.__v
      },
      { requestPdf: { data: pdf, contentType: "application/pdf", fileName } }
    );

    res.type("application/pdf");
    res.attachment(fileName);
    res.send(pdf);
  } catch (error) {
    next(error);
  }
});


export default router;
