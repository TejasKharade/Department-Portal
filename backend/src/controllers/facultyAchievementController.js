import mongoose from "mongoose";
import Achievement from "../models/Achievement.js";
import { achievementCategories } from "../config/achievementCategories.js";
import { buildAchievementReport, sortAchievementsByRoll } from "../services/achievementReport.js";

const validCategory = (category) => typeof category === "string" && Object.hasOwn(achievementCategories, category);
const loadCategory = (category) => Achievement.find({ category })
  .populate("student", "name prn rollNo batch").lean();

export async function getFacultyAchievements(req, res, next) {
  try {
    const { category } = req.query;
    if (category && !validCategory(category)) return res.status(400).json({ success: false, message: "Choose a valid category." });
    const counts = await Achievement.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]);
    const items = category ? await loadCategory(category) : [];
    const data = sortAchievementsByRoll(items).map((item) => ({
      _id: item._id, category: item.category, student: item.student,
      details: item.details, createdAt: item.createdAt,
      files: (item.files || []).map(({ _id, field, fileName }) => ({ _id, field, fileName }))
    }));
    res.json({ success: true, categories: achievementCategories, counts: Object.fromEntries(counts.map((c) => [c._id, c.count])), data });
  } catch (error) { next(error); }
}

export async function downloadAchievementReport(req, res, next) {
  try {
    const { category } = req.query;
    if (!validCategory(category)) return res.status(400).json({ success: false, message: "Choose a valid category." });
    const buffer = await buildAchievementReport(category, await loadCategory(category));
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${category}-achievements.xlsx"`);
    res.send(Buffer.from(buffer));
  } catch (error) { next(error); }
}

export async function downloadAchievementFile(req, res, next) {
  try {
    const { id, fileId } = req.params;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(fileId)) return res.sendStatus(400);
    const item = await Achievement.findById(id);
    const file = item?.files.id(fileId);
    if (!file) return res.sendStatus(404);
    res.download(file.filePath, file.fileName, (error) => error && next(error));
  } catch (error) { next(error); }
}
