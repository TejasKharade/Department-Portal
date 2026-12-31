import express from "express";
import multer from "multer";
import mongoose from "mongoose";
import path from "path";
import fs from "fs";
import { unlink } from "fs/promises";
import { randomUUID } from "crypto";
import { fileURLToPath } from "url";
import Achievement from "../models/Achievement.js";
import { achievementCategories, validateSubmission } from "../config/achievementCategories.js";
import { requireAuth, requireRole, requireOwnStudentPrn } from "../middleware/authMiddleware.js";

const uploadDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../uploads/achievements");
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED = { "application/pdf": ".pdf", "image/jpeg": ".jpg", "image/png": ".png" };

// Every file input used by any category, with its largest allowed count.
const fileFields = {};
for (const { fields } of Object.values(achievementCategories)) {
  for (const field of fields.filter((item) => item.type === "file")) {
    fileFields[field.name] = Math.max(fileFields[field.name] || 0, field.max);
  }
}

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) => cb(null, `${randomUUID()}${ALLOWED[file.mimetype]}`)
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 20 },
  fileFilter: (req, file, cb) =>
    Object.hasOwn(ALLOWED, file.mimetype)
      ? cb(null, true)
      : cb(Object.assign(new Error("Only PDF, JPG and PNG files are allowed."), { badType: true }))
}).fields(Object.entries(fileFields).map(([name, maxCount]) => ({ name, maxCount })));

function receiveFiles(req, res, next) {
  upload(req, res, (error) => {
    if (!error) return next();
    if (error.badType) return res.status(400).json({ success: false, message: error.message });
    if (error instanceof multer.MulterError) {
      return res.status(400).json({ success: false, message: "Each file must be 10 MB or less, with at most 20 files." });
    }
    next(error);
  });
}

const removeFiles = (paths) => Promise.all(paths.map((p) => unlink(p).catch(() => {})));

const toClient = (doc) => {
  const data = doc.toObject({ flattenMaps: true });
  delete data.status;
  delete data.reviewRemarks;
  // never expose server paths
  data.files = data.files.map(({ _id, field, fileName }) => ({ _id, field, fileName }));
  return data;
};

const router = express.Router();
const ownStudent = [requireAuth, requireRole("student"), requireOwnStudentPrn];

router.get("/:prn/achievements", ...ownStudent, async (req, res, next) => {
  try {
    const items = await Achievement.find({ student: req.student._id }).sort({ createdAt: -1 });
    res.json({ success: true, categories: achievementCategories, data: items.map(toClient) });
  } catch (error) {
    next(error);
  }
});

router.post("/:prn/achievements", ...ownStudent, receiveFiles, async (req, res, next) => {
  const uploaded = Object.values(req.files || {}).flat();
  let kept = [];
  try {
    const { category } = req.body || {};
    const { details, accepted, error } = validateSubmission(category, req.body, req.files);
    if (error) return res.status(400).json({ success: false, message: error });

    const item = await Achievement.create({
      student: req.student._id,
      category,
      details,
      files: accepted.map((f) => ({ field: f.fieldname, fileName: f.originalname, filePath: f.path }))
    });
    kept = accepted.map((f) => f.path);
    res.status(201).json({ success: true, data: toClient(item) });
  } catch (error) {
    next(error);
  } finally {
    await removeFiles(uploaded.map((f) => f.path).filter((p) => !kept.includes(p)));
  }
});

router.patch("/:prn/achievements/:id", ...ownStudent, receiveFiles, async (req, res, next) => {
  const uploaded = Object.values(req.files || {}).flat();
  let keptUploads = new Set();
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(400);
    const item = await Achievement.findOne({ _id: req.params.id, student: req.student._id });
    if (!item) return res.status(404).json({ success: false, message: "Record not found." });

    let keepIds;
    try {
      keepIds = JSON.parse(req.body.keepFileIds || "[]");
    } catch {
      return res.status(400).json({ success: false, message: "Invalid attachment selection." });
    }
    if (!Array.isArray(keepIds)) {
      return res.status(400).json({ success: false, message: "Invalid attachment selection." });
    }
    const retained = item.files.filter((file) => keepIds.includes(String(file._id)));
    const combined = {};
    for (const file of retained) {
      const ext = path.extname(file.filePath).toLowerCase();
      const mimetype = Object.keys(ALLOWED).find((type) => ALLOWED[type] === ext) ||
        (ext === ".jpeg" ? "image/jpeg" : "");
      (combined[file.field] ||= []).push({
        fieldname: file.field, originalname: file.fileName, path: file.filePath, mimetype, existing: file
      });
    }
    for (const file of uploaded) (combined[file.fieldname] ||= []).push(file);
    const { details, accepted, error } = validateSubmission(item.category, req.body, combined);
    if (error) return res.status(400).json({ success: false, message: error });

    const retainedPaths = new Set(accepted.filter((file) => file.existing).map((file) => file.path));
    const removed = item.files.filter((file) => !retainedPaths.has(file.filePath));
    item.details = details;
    item.files = accepted.map((file) => file.existing || ({
      field: file.fieldname, fileName: file.originalname, filePath: file.path
    }));
    await item.save();
    keptUploads = new Set(accepted.filter((file) => !file.existing).map((file) => file.path));
    await removeFiles(removed.map((file) => file.filePath));
    res.json({ success: true, data: toClient(item) });
  } catch (error) {
    next(error);
  } finally {
    await removeFiles(uploaded.map((file) => file.path).filter((filePath) => !keptUploads.has(filePath)));
  }
});

router.get("/:prn/achievements/:id/files/:fileId", ...ownStudent, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(400);
    const item = await Achievement.findOne({ _id: req.params.id, student: req.student._id });
    const file = item?.files.id(req.params.fileId);
    if (!file) return res.sendStatus(404);
    res.download(file.filePath, file.fileName, (error) => error && next(error));
  } catch (error) {
    next(error);
  }
});

router.delete("/:prn/achievements/:id", ...ownStudent, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(400);
    const item = await Achievement.findOneAndDelete({
      _id: req.params.id,
      student: req.student._id
    });
    if (!item) return res.status(404).json({ success: false, message: "Record not found." });
    await removeFiles(item.files.map((f) => f.filePath));
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;
