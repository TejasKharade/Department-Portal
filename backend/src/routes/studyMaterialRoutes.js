import express from "express";

import upload from "../middleware/studyMaterialUpload.js";

import {
  createStudyMaterial,
  addStudyMaterialFiles,
  deleteStudyMaterialFile,
  deleteStudyMaterial,
  downloadStudyMaterialFile
} from "../controllers/studyMaterialController.js";

import {
  requireAuth,
  requireRole
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.post(
  "/",
  requireAuth,
  requireRole("faculty"),
  upload,
  createStudyMaterial
  
);

router.post(
  "/:materialId/files",
  requireAuth,
  requireRole("faculty"),
  upload,
  addStudyMaterialFiles
);

router.delete(
  "/:materialId/files/:fileId",
  requireAuth,
  requireRole("faculty"),
  deleteStudyMaterialFile
);

router.delete(
  "/:materialId",
  requireAuth,
  requireRole("faculty"),
  deleteStudyMaterial
);

router.get(
  "/:materialId/files/:fileId/download",
  requireAuth,
  downloadStudyMaterialFile
);

export default router;
