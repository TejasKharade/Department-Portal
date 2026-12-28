const express = require("express");

const upload = require("../middleware/studyMaterialUpload");

const {
  createStudyMaterial,
  addStudyMaterialFiles,
  deleteStudyMaterialFile,
  deleteStudyMaterial,
  downloadStudyMaterialFile
} = require("../controllers/studyMaterialController");

const {
  requireAuth,
  requireRole
} = require("../middleware/authMiddleware");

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

module.exports = router;
