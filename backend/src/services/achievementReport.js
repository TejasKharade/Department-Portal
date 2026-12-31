import ExcelJS from "exceljs";
import { achievementCategories } from "../config/achievementCategories.js";

export function sortAchievementsByRoll(items) {
  return [...items].sort((a, b) =>
    String(a.student?.rollNo || "").localeCompare(String(b.student?.rollNo || ""), "en", { numeric: true }) ||
    String(a.student?.prn || "").localeCompare(String(b.student?.prn || ""), "en", { numeric: true }) ||
    new Date(b.createdAt) - new Date(a.createdAt)
  );
}

export async function buildAchievementReport(category, items) {
  const definition = achievementCategories[category];
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Achievements");
  sheet.columns = [
    { header: "Roll no.", key: "roll", width: 14 },
    { header: "PRN", key: "prn", width: 17 },
    { header: "Student name", key: "name", width: 28 },
    { header: "Batch", key: "batch", width: 10 },
    { header: "Category", key: "category", width: 27 },
    { header: "Saved date", key: "date", width: 16 },
    ...definition.fields.map((field) => ({ header: field.label, key: `field_${field.name}`, width: 28 }))
  ];
  for (const item of sortAchievementsByRoll(items)) {
    const row = {
      roll: item.student?.rollNo || "", prn: item.student?.prn || "",
      name: item.student?.name || "", batch: item.student?.batch || "",
      category: definition.label, date: item.createdAt ? new Date(item.createdAt).toISOString().slice(0, 10) : ""
    };
    for (const field of definition.fields) {
      row[`field_${field.name}`] = field.type === "file"
        ? (item.files || []).filter((file) => file.field === field.name).map((file) => file.fileName).join(", ")
        : item.details?.[field.name] || "";
    }
    sheet.addRow(row);
  }
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF173A5C" } };
  sheet.autoFilter = { from: "A1", to: { row: 1, column: sheet.columnCount } };
  return workbook.xlsx.writeBuffer();
}
