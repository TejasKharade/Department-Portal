const test = require("node:test");
const assert = require("node:assert/strict");
const { getLabDeadline } = require("../src/utils/labDeadline");

test("date-only and legacy deadlines include the full India day", () => {
  const expected = "2026-12-30T18:29:59.999Z";
  assert.equal(getLabDeadline("2026-12-30").toISOString(), expected);
  assert.equal(getLabDeadline(new Date("2026-12-30T00:00:00.000Z")).toISOString(), expected);
  assert.ok(getLabDeadline("2026-12-30").getTime() > Date.parse("2026-12-30T23:00:00+05:30"));
  assert.ok(getLabDeadline("2026-12-30").getTime() < Date.parse("2026-12-31T00:00:00+05:30"));
});

test("explicit times are preserved and invalid dates rejected", () => {
  assert.equal(getLabDeadline("2026-12-30T12:00:00Z").toISOString(), "2026-12-30T12:00:00.000Z");
  assert.equal(getLabDeadline("2026-02-30"), null);
  assert.equal(getLabDeadline(null), null);
});
