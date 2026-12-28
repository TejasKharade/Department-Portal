const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Student = require("../models/student");

function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;

  const cookieToken = req.cookies?.authToken;
  const bearerToken = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : null;
  const token = cookieToken || bearerToken;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required"
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"]
    });

    if (!payload.sub || !payload.role) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token"
      });
    }

    req.user = {
      id: payload.sub,
      role: payload.role
    };

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `${role} access required`
      });
    }

    return next();
  };
}

async function requireOwnStudentPrn(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.user.id)) {
      return res.status(401).json({
        success: false,
        message: "Invalid student account"
      });
    }

    const student = await Student.findById(req.user.id).select("prn");

    if (!student) {
      return res.status(401).json({
        success: false,
        message: "Student account not found"
      });
    }

    if (student.prn !== req.params.prn.toUpperCase()) {
      return res.status(403).json({
        success: false,
        message: "You can access only your own student data"
      });
    }

    req.student = student;
    return next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  requireAuth,
  requireRole,
  requireOwnStudentPrn
};
