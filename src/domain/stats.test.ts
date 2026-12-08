import assert from "node:assert/strict";
import test from "node:test";

import { addDays } from "./dates";
import { visibleLength, normalizeDiary } from "./text";
import { curveSegments, currentStreak, distribution, longestStreak, recordsInWindow } from "./stats";
import { buildYearColumns } from "./year";
import { interpretLoad, prepareSave, type MoodRecord } from "./records";
import type { MoodLevel } from "./mood";

const today = "2026-12-07";
const initial = ["2026-12-01", "2026-12-02", "2026-12-04", "2026-12-05", "2026-12-06"];

test("documented streak, window, and curve gaps", () => {
  assert.equal(currentStreak(initial, today), 3);
  const windowDates = initial.filter((date) => date >= addDays(today, -6) && date <= today);
  assert.deepEqual(windowDates, initial);
  assert.equal(windowDates.length, 5);
  const segments = curveSegments(initial.map((date) => ({ date, level: 3 as MoodLevel })));
  assert.deepEqual(
    segments.map((segment) => segment.map((point) => point.date)),
    [
      ["2026-12-01", "2026-12-02"],
      ["2026-12-04", "2026-12-05", "2026-12-06"],
    ],
  );
});

test("backfill, record today, then delete changes the counts", () => {
  const afterBackfill = [...initial, "2026-12-03"];
  assert.equal(currentStreak(afterBackfill, today), 6);
  assert.equal(afterBackfill.filter((date) => date >= addDays(today, -6)).length, 6);
  const afterToday = [...afterBackfill, today];
  assert.equal(currentStreak(afterToday, today), 7);
  const afterDelete = afterToday.filter((date) => date !== "2026-12-05");
  assert.equal(currentStreak(afterDelete, today), 2);
  assert.equal(longestStreak(afterDelete, today), 4);
});

test("today without a record still counts yesterday's streak", () => {
  assert.equal(currentStreak(["2026-12-05", "2026-12-06"], today), 2);
  assert.equal(currentStreak(["2026-12-04"], today), 0);
});

test("distribution keeps every level and ignores dates outside the window", () => {
  const rows = [
    { date: "2026-12-01", level: 1 as MoodLevel },
    { date: "2026-12-02", level: 5 as MoodLevel },
    { date: "2026-11-01", level: 3 as MoodLevel },
  ];
  const inside = recordsInWindow(rows, "2026-12-01", today);
  assert.deepEqual(distribution(inside.map((row) => row.level)), { 1: 1, 2: 0, 3: 0, 4: 0, 5: 1 });
});

test("year grid starts on Monday and keeps leap day", () => {
  const columns = buildYearColumns(2024);
  const days = columns.flatMap((column) => column.filter((cell) => cell.kind === "day"));
  assert.equal(days[0]?.kind === "day" ? days[0].date : "", "2024-01-01");
  assert.ok(days.some((cell) => cell.kind === "day" && cell.date === "2024-02-29"));
  assert.equal(columns[0]?.[0]?.kind === "day" ? columns[0][0].date : columns[0]?.[0]?.kind, "2024-01-01");
});

test("diary length counts one grapheme and blank text saves empty", () => {
  assert.equal(visibleLength("a🙂b"), 3);
  assert.equal(visibleLength(" \n"), 2);
  assert.equal(normalizeDiary("  \n "), "");
  assert.equal(normalizeDiary(" 今天 "), " 今天 ");
});

test("save replaces the same date and refuses a future date", () => {
  const now = new Date("2026-12-07T12:00:00.000Z");
  const created = prepareSave(null, { recordDate: "2026-12-06", moodLevel: 4, diary: "  ", today, now });
  assert.notEqual(created, "unchanged");
  if (created === "unchanged") return;
  assert.equal(created.diary, "");
  const same = prepareSave(created, { recordDate: "2026-12-06", moodLevel: 4, diary: "", today, now });
  assert.equal(same, "unchanged");
  const updated = prepareSave(created, {
    recordDate: "2026-12-06",
    moodLevel: 2,
    diary: "补一句",
    today,
    now: new Date("2026-12-08T01:00:00.000Z"),
  });
  assert.notEqual(updated, "unchanged");
  if (updated === "unchanged") return;
  assert.equal(updated.recordId, created.recordId);
  assert.equal(updated.createdAt, created.createdAt);
  assert.notEqual(updated.updatedAt, created.updatedAt);
  assert.throws(() => prepareSave(null, { recordDate: "2026-12-08", moodLevel: 3, diary: "", today, now }));
});

test("a failed read is not treated as an empty journal", () => {
  assert.equal(interpretLoad<MoodRecord[]>(null, new Error("disk")).status, "error");
  assert.equal(interpretLoad<MoodRecord[]>([], null).status, "ready");
  assert.equal(interpretLoad<MoodRecord[] | null>(null, null).status, "loading");
});
