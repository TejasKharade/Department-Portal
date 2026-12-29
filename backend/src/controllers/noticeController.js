const Student = require("../models/student");
const Notice = require("../models/Notice");
const Faculty = require("../models/Faculty");
const mongoose = require("mongoose");

// ************* Utilities *********************
// Create a notice record
async function createNoticeRecord(details, facultyId) {
  const {
    title,
    description,
    track,
    publishedAt
  } = details;

  return await Notice.create({
    title,
    description,
    track,
    publishedAt,
    createdBy: facultyId
  });
}

// Update notice details
async function updateNoticeRecord(noticeId, details, facultyId) {
  const notice = await Notice.findOne({
    _id: noticeId,
    createdBy: facultyId,
    isActive: true
  });

  if (!notice) return null;

  const { title, description, track, publishedAt } = details;

  if (title !== undefined) notice.title = title;
  if (description !== undefined) notice.description = description;
  if (track !== undefined) notice.track = track;
  if (publishedAt !== undefined) notice.publishedAt = publishedAt;

  return notice.save();
}

// Deactivate a notice
async function deactivateNoticeRecord(noticeId, facultyId) {
  const notice = await Notice.findOne({
    _id: noticeId,
    createdBy: facultyId,
    isActive: true
  });

  if (!notice) return null;

  notice.isActive = false;

  return notice.save();
}

// ******************** Req handling **********************************



// Retrieve notices for a student
async function getStudentNotices(req, res, next) {
  try {
    const prn = req.params.prn.toUpperCase();

    const student = await Student.findOne({ prn });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    const notices = await Notice.find({
      isActive: true,
      track: {
        $in: ["ALL", student.assignedTrack]
      },
      publishedAt: {
        $lte: new Date()
      }
    })
      .populate("createdBy", "name")
      .sort({ publishedAt: -1 });

    return res.status(200).json({
      success: true,
      count: notices.length,
      data: notices
    });
  } catch (error) {
    next(error);
  }
}


async function createNotice(req, res, next) {
  try {
    const { title, description, track } = req.body || {};
    const facultyId = req.user?.id;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: "Title and description are required"
      });
    }

    if (!mongoose.isValidObjectId(facultyId)) {
      return res.status(401).json({
        success: false,
        message: "Valid faculty login required"
      });
    }

    const faculty = await Faculty.findOne({
      _id: facultyId,
      isActive: true
    });

    if (!faculty) {
      return res.status(403).json({
        success: false,
        message: "Active faculty account required"
      });
    }

    const notice = await createNoticeRecord(
      { title, description, track },
      faculty._id
    );

    return res.status(201).json({
      success: true,
      message: "Notice created",
      data: notice
    });
  } catch (error) {
    next(error);
  }
}

async function updateNotice(req, res, next) {
  try {
    const { noticeId } = req.params;

    if (!mongoose.isValidObjectId(noticeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notice ID"
      });
    }

    const notice = await updateNoticeRecord(
      noticeId,
      req.body || {},
      req.user.id
    );

    if (!notice) {
      return res.status(404).json({
        success: false,
        message: "Notice not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notice updated",
      data: notice
    });
  } catch (error) {
    next(error);
  }
}

async function deleteNotice(req, res, next) {
  try {
    const { noticeId } = req.params;

    if (!mongoose.isValidObjectId(noticeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notice ID"
      });
    }

    const notice = await deactivateNoticeRecord(
      noticeId,
      req.user.id
    );

    if (!notice) {
      return res.status(404).json({
        success: false,
        message: "Notice not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notice deactivated"
    });
  } catch (error) {
    next(error);
  }
}

async function getFacultyNotices(req, res, next) {
  try {
    const notices = await Notice.find({
      isActive: true,
      publishedAt: { $lte: new Date() }
    })
      .populate("createdBy", "name facultyId")
      .sort({ publishedAt: -1 });

    return res.status(200).json({
      success: true,
      count: notices.length,
      data: notices
    });
  } catch (error) {
    next(error);
  }
}



module.exports = {
  getStudentNotices,
  createNotice,
  updateNotice,
  deleteNotice,
  getFacultyNotices
};
