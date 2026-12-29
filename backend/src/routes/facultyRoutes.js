const express = require("express");
const {
  getFacultyAssignmentSubmissions,
  downloadFacultySubmissionFile
} = require("../controllers/submissionController");

const {
  getFacultyNotices,
  createNotice,
  updateNotice,
  deleteNotice
} = require("../controllers/noticeController");

const {
  getFacultyStudyMaterials
} = require("../controllers/studyMaterialController");

const {
  getAvailableFaculty,
  getFacultyCourses,
  getFacultyLabAssignments,
  updateFacultyLabAssignment
} = require("../controllers/facultyController");

const {
  requireAuth,
  requireRole
} = require("../middleware/authMiddleware");

const router = express.Router();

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

module.exports = router;
