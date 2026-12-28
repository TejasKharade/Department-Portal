const express = require("express");

const {
  studentLogin,
  facultyLogin,
  changePassword,
  logout,
  getCurrentUser
} = require("../controllers/authController");


const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/student/login", studentLogin);
router.post("/faculty/login", facultyLogin);
router.patch("/password", requireAuth, changePassword);
router.post("/logout", logout);
router.get("/me", requireAuth, getCurrentUser);

module.exports = router;
