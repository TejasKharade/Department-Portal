import express from "express";

import {
  getStudent,
  getStudentCourses,
<<<<<<< HEAD
  getStudentLabAssignments
} from "../controllers/studentsController.js";
=======
  getStudentLabAssignments,
  getStudentCourseSyllabus
} = require("../controllers/studentsController");
>>>>>>> origin/main

import {
  getStudentNotices
} from "../controllers/noticeController.js";

import {
  getStudentStudyMaterials
} from "../controllers/studyMaterialController.js";

import {
  requireAuth,
  requireRole,
  requireOwnStudentPrn
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(
  "/:prn",
  requireAuth,
  requireRole("student"),
  requireOwnStudentPrn
);

router.get("/:prn/lab-assignments", getStudentLabAssignments);
router.get("/:prn/courses/:courseCode/syllabus", getStudentCourseSyllabus);
router.get("/:prn/courses", getStudentCourses);
router.get("/:prn", getStudent);
router.get("/:prn/notices", getStudentNotices);
router.get("/:prn/study-materials", getStudentStudyMaterials)

export default router;
