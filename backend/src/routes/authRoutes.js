import express from "express";

import {
  studentLogin,
  facultyLogin,
  changePassword,
  logout,
  getCurrentUser
} from "../controllers/authController.js";


<<<<<<< HEAD
import { requireAuth } from "../middleware/authMiddleware.js";
=======
const { requireAuth } = require("../middleware/authMiddleware");
const { loginRateLimit } = require("../middleware/loginRateLimit");
>>>>>>> origin/main

const router = express.Router();

router.post("/student/login", loginRateLimit("student", "prn"), studentLogin);
router.post("/faculty/login", loginRateLimit("faculty", "facultyId"), facultyLogin);
router.patch("/password", requireAuth, changePassword);
router.post("/logout", logout);
router.get("/me", requireAuth, getCurrentUser);

export default router;
