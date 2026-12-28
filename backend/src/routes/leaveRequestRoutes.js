const express = require("express");
const uploadProofFiles = require("../middleware/leaveProofUpload");
const {
  requireAuth,
  requireRole
} = require("../middleware/authMiddleware");

const {
  createLeaveRequest,
  getStudentLeaveRequests,
  updateLeaveRequest,
  addLeaveProofFiles,
  removeLeaveProofFile,
  deleteLeaveRequest,
  getPendingLeaveRequests,
  reviewLeaveRequest,
  downloadLeaveProof
} = require("../controllers/leaveRequestController");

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


module.exports = router;
