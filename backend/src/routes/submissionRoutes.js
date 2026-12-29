const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");
const {
  requireAuth,
  requireRole,
  requireOwnStudentPrn
} = require("../middleware/authMiddleware");


const {
  submitAssignment,
  getStudentSubmissions,
  addSubmissionFiles,
  downloadSubmissionFile,
  removeSubmissionFile
} = require("../controllers/submissionController");

const router = express.Router();

router.use(
  "/:prn",
  requireAuth,
  requireRole("student"),
  requireOwnStudentPrn
);

const uploadDirectory = path.join(
  __dirname,
  "../../uploads/submissions"
);

fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname);
    cb(null, `${randomUUID()}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: {
    files: 10
  }
});

router.post(
  "/:prn/lab-assignments/:assignmentId/submissions",
  upload.array("files", 10),
  submitAssignment
);

router.get(
  "/:prn/submissions",
  getStudentSubmissions
);

router.post(
  "/:prn/submissions/:submissionId/files",
  upload.array("files", 10),
  addSubmissionFiles
);

router.delete(
  "/:prn/submissions/:submissionId/files/:fileId",
  removeSubmissionFile
);

router.get(
  "/:prn/submissions/:submissionId/files/:fileId/download",
  downloadSubmissionFile
);

router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  next(err);
});

module.exports = router;
