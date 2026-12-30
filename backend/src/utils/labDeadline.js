// Date-only deadlines in the portal use the department's India time zone.
// Older records stored date inputs as midnight UTC.
function endOfIndiaDay(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const midnight = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(midnight.getTime()) || midnight.toISOString().slice(0, 10) !== date) return null;
  return new Date(`${date}T23:59:59.999+05:30`);
}

function getLabDeadline(value) {
  if (!value) return null;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return endOfIndiaDay(value);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const iso = date.toISOString();
  if (iso.endsWith("T00:00:00.000Z")) return endOfIndiaDay(iso.slice(0, 10));
  return date;
}

module.exports = { getLabDeadline };
