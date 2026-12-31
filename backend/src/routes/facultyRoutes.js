import express from "express";
import {
  getFacultyAchievements,
  downloadAchievementReport,
  downloadAchievementFile
} from "../controllers/facultyAchievementController.js";
import {
  getFacultyAssignmentSubmissions,
  downloadFacultySubmissionFile
} from "../controllers/submissionController.js";

import {
  getFacultyNotices,
  createNotice,
  updateNotice,
  deleteNotice
} from "../controllers/noticeController.js";

import {
  getFacultyStudyMaterials
} from "../controllers/studyMaterialController.js";

import {
  getAvailableFaculty,
  getFacultyCourses,
  getFacultyLabAssignments,
  updateFacultyLabAssignment
} from "../controllers/facultyController.js";

import {
  requireAuth,
  requireRole
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/achievements", requireAuth, requireRole("faculty"), getFacultyAchievements);
router.get("/achievements/report", requireAuth, requireRole("faculty"), downloadAchievementReport);
router.get("/achievements/:id/files/:fileId", requireAuth, requireRole("faculty"), downloadAchievementFile);

router.get(
  "/available",
  requireAuth,
  requireRole("student"),
  getAvailableFaculty
);

router.get(
  "/courses",
  requireAuth,
  requireRole("faculty"),
  getFacultyCourses
);

router.get(
  "/lab-assignments",
  requireAuth,
  requireRole("faculty"),
  getFacultyLabAssignments
);

router.get(
  "/lab-assignments/:assignmentId/submissions",
  requireAuth,
  requireRole("faculty"),
  getFacultyAssignmentSubmissions
);

router.get(
  "/submissions/:submissionId/files/:fileId/download",
  requireAuth,
  requireRole("faculty"),
  downloadFacultySubmissionFile
);

router.patch(
  "/lab-assignments/:assignmentId",
  requireAuth,
  requireRole("faculty"),
  updateFacultyLabAssignment
);

router.get(
  "/notices",
  requireAuth,
  requireRole("faculty"),
  getFacultyNotices
);

router.post(
  "/notices",
  requireAuth,
  requireRole("faculty"),
  createNotice
);

router.patch(
  "/notices/:noticeId",
  requireAuth,
  requireRole("faculty"),
  updateNotice
);

router.delete(
  "/notices/:noticeId",
  requireAuth,
  requireRole("faculty"),
  deleteNotice
);

router.get(
  "/study-materials",
  requireAuth,
  requireRole("faculty"),
  getFacultyStudyMaterials
);

export default router;
