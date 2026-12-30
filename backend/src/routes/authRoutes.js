import express from "express";

import {
  studentLogin,
  facultyLogin,
  changePassword,
  logout,
  getCurrentUser
} from "../controllers/authController.js";


import { requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/student/login", studentLogin);
router.post("/faculty/login", facultyLogin);
router.patch("/password", requireAuth, changePassword);
router.post("/logout", logout);
router.get("/me", requireAuth, getCurrentUser);

export default router;
