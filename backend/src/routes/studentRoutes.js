const express = require("express");

const {
  getStudent,
  getStudentCourses,
  getStudentLabAssignments
} = require("../controllers/studentsController");

const {
  getStudentNotices
} = require("../controllers/noticeController");

const {
  getStudentStudyMaterials
} = require("../controllers/studyMaterialController");

const {
  requireAuth,
  requireRole,
  requireOwnStudentPrn
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(
  "/:prn",
  requireAuth,
  requireRole("student"),
  requireOwnStudentPrn
);

router.get("/:prn/lab-assignments", getStudentLabAssignments);
router.get("/:prn/courses", getStudentCourses);
router.get("/:prn", getStudent);
router.get("/:prn/notices", getStudentNotices);
router.get("/:prn/study-materials", getStudentStudyMaterials)

module.exports = router;
