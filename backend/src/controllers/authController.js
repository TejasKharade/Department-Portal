import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import Student from "../models/student.js";
import Faculty from "../models/Faculty.js";

const authCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/"
};

function setAuthCookie(res, token) {
  res.cookie("authToken", token, {
    ...authCookieOptions,
    maxAge: 2 * 60 * 60 * 1000
  });
}


function createLoginToken(accountId, role) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing from environment variables.");
  }

  return jwt.sign(
    { role },
    secret,
    {
      subject: accountId.toString(),
      expiresIn: "2h",
      algorithm: "HS256"
    }
  );
}

async function studentLogin(req, res, next) {
  try {
    const { prn, password } = req.body || {};

    if (!prn || !password) {
      return res.status(400).json({
        success: false,
        message: "PRN and password are required"
      });
    }

    const student = await Student.findOne({
      prn: prn.trim().toUpperCase()
    }).select("+passwordHash");

    console.log("Received PRN:", prn.trim().toUpperCase());
    console.log("Student found:", !!student);

    if (student) {
      console.log("Stored PRN:", student.prn);
      console.log("Password hash exists:", !!student.passwordHash);
      console.log("Hash type:", typeof student.passwordHash);
    }

    if (!student || !student.passwordHash) {
      return res.status(401).json({
        success: false,
        message: "Invalid PRN or password"
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      student.passwordHash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid PRN or password"
      });
    }

    const token = createLoginToken(student._id, "student");
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      user: {
        id: student._id,
        role: "student",
        prn: student.prn,
        rollNo: student.rollNo,
        assignedTrack: student.assignedTrack,
        assignedMdmCourseCode: student.assignedMdmCourseCode || null
      }
    });
  } catch (error) {
    next(error);
  }
}

async function facultyLogin(req, res, next) {
  try {
    const { facultyId, password } = req.body || {};

    if (!facultyId || !password) {
      return res.status(400).json({
        success: false,
        message: "Faculty ID and password are required"
      });
    }

    const faculty = await Faculty.findOne({
      facultyId: facultyId.trim().toUpperCase()
    }).select("+passwordHash");

    if (!faculty || !faculty.passwordHash || !faculty.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid faculty ID or password"
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      faculty.passwordHash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid faculty ID or password"
      });
    }

    const token = createLoginToken(faculty._id, "faculty");
    setAuthCookie(res, token);

    return res.status(200).json({
      success: true,
      user: {
        id: faculty._id,
        role: "faculty",
        facultyId: faculty.facultyId,
        name: faculty.name
      }
    });
  } catch (error) {
    next(error);
  }
}

async function getCurrentUser(req, res, next) {
  try {
    if (req.user.role === "student") {
      const student = await Student.findById(req.user.id);

      if (!student) {
        return res.status(401).json({
          success: false,
          message: "Student account not found",
        });
      }

      return res.status(200).json({
        success: true,
        user: {
          id: student._id,
          role: "student",
          prn: student.prn,
          rollNo: student.rollNo,
          assignedTrack: student.assignedTrack,
          assignedMdmCourseCode: student.assignedMdmCourseCode || null,
        },
      });
    }

    if (req.user.role === "faculty") {
      const faculty = await Faculty.findById(req.user.id);

      if (!faculty || !faculty.isActive) {
        return res.status(401).json({
          success: false,
          message: "Faculty account not found or inactive",
        });
      }

      return res.status(200).json({
        success: true,
        user: {
          id: faculty._id,
          role: "faculty",
          facultyId: faculty.facultyId,
          name: faculty.name,
        },
      });
    }

    return res.status(403).json({
      success: false,
      message: "Student or faculty access required",
    });
  } catch (error) {
    next(error);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required"
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters"
      });
    }

    const Account =
      req.user.role === "student"
        ? Student
        : req.user.role === "faculty"
          ? Faculty
          : null;

    if (!Account) {
      return res.status(403).json({
        success: false,
        message: "Student or faculty access required"
      });
    }

    const account = await Account.findById(req.user.id)
      .select("+passwordHash");

    if (!account || (req.user.role === "faculty" && !account.isActive)) {
      return res.status(404).json({
        success: false,
        message: "Account not found or inactive"
      });
    }

    const currentPasswordMatches = await bcrypt.compare(
      currentPassword,
      account.passwordHash
    );

    if (!currentPasswordMatches) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect"
      });
    }

    account.passwordHash = await bcrypt.hash(newPassword, 12);
    await account.save();

    return res.status(200).json({
      success: true,
      message: "Password changed successfully"
    });
  } catch (error) {
    next(error);
  }
}

function logout(req, res) {
  res.clearCookie("authToken", authCookieOptions);

  return res.status(200).json({
    success: true,
    message: "Logged out successfully"
  });
}

export {
  studentLogin,
  facultyLogin,
  changePassword,
  logout,
  getCurrentUser
};
