<<<<<<< HEAD
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import {
=======
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");
const { uploadOptions, handleUploadLimits } = require("../middleware/uploadLimits");
const {
>>>>>>> origin/main
  requireAuth,
  requireRole,
  requireOwnStudentPrn
} from "../middleware/authMiddleware.js";


import {
  submitAssignment,
  getStudentSubmissions,
  addSubmissionFiles,
  downloadSubmissionFile,
  removeSubmissionFile
} from "../controllers/submissionController.js";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
  ...uploadOptions("lab")
});
const uploadLabFiles = handleUploadLimits(upload.array("files"), "lab");

router.post(
  "/:prn/lab-assignments/:assignmentId/submissions",
  uploadLabFiles,
  submitAssignment
);

router.get(
  "/:prn/submissions",
  getStudentSubmissions
);

router.post(
  "/:prn/submissions/:submissionId/files",
  uploadLabFiles,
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

export default router;
