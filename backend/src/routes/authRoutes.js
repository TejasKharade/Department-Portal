import express from "express";

import {
  studentLogin,
  facultyLogin,
  changePassword,
  logout,
  getCurrentUser
} from "../controllers/authController.js";


import { requireAuth } from "../middleware/authMiddleware.js";
import { loginRateLimit } from "../middleware/loginRateLimit.js";

const router = express.Router();

router.post("/student/login", loginRateLimit("student", "prn"), studentLogin);
router.post("/faculty/login", loginRateLimit("faculty", "facultyId"), facultyLogin);
router.patch("/password", requireAuth, changePassword);
router.post("/logout", logout);
router.get("/me", requireAuth, getCurrentUser);

export default router;
