import { describe, expect, it } from "vitest";
import { parseDailyMarks, planDailyImport } from "../src/lib/attendanceImport.js";

const rows = [["Date", "Name", "Gender", "AM", "PM", "Note"],
  ["2026-09-14", "ADA OKE", "F", 1, 1, ""], ["2026-09-14", "BOLA TUNDE", "M", 1, 0, ""], ["2026-09-14", "GHOST PERSON", "M", 1, 1, ""],
  ["2026-09-15", "ADA OKE", "F", 0, 0, ""], ["2026-09-15", "BOLA TUNDE", "M", 0, 0, ""],
  ["2026-09-16", "OKE ADA", "F", 1, 0, ""], ["2026-09-19", "ADA OKE", "F", 1, 1, ""], ["2026-12-18", "ADA OKE", "F", 1, 1, ""],
  ["2026-09-17", "HOLIDAY", "", "", "", "Eid"], ["bad", "X", "", 1, 1, ""]];
const roster = [{ id: "a", name: "ADA OKE" }, { id: "b", name: "BOLA TUNDE" }];
const run = (existing = { att: {}, hol: {} }) => planDailyImport({ parsed: parseDailyMarks(rows), roster, existing, termStart: "2026-09-14", weeks: 13 });

describe("daily marks import", () => {
  it("rejects a file without the expected columns", () => { expect(parseDailyMarks([["Name", "Percent"]]).error).toMatch(/daily marks/); });
  it("counts unreadable rows", () => { expect(parseDailyMarks(rows).bad).toBe(1); });
  it("matches by name in any order, keeps AM/PM, lists unknown names", () => {
    const p = run();
    expect(p.newDays["2026-09-14"]).toEqual({ a: { morning: true, afternoon: true }, b: { morning: true } });
    expect(p.newDays["2026-09-16"]).toEqual({ a: { morning: true } });
    expect(p.unmatched).toEqual(["GHOST PERSON"]); expect(p.matched).toBe(2);
  });
  it("skips weekends, days outside the term and days with no marks", () => {
    const p = run(); expect(p.dates).toEqual(["2026-09-14", "2026-09-16"]);
    expect(p.skipped.outside).toEqual(expect.arrayContaining(["2026-09-15", "2026-09-19", "2026-12-18"]));
  });
  it("never overwrites a day that already has marks, and only adds new holidays", () => {
    const p = run({ att: { "2026-09-14": { a: { morning: true } } }, hol: { "2026-09-17": {} } });
    expect(p.dates).toEqual(["2026-09-16"]); expect(p.skipped.existing).toEqual(["2026-09-14"]); expect(p.holidays).toEqual([]);
    expect(run().holidays).toEqual([{ date: "2026-09-17", label: "Eid" }]);
  });
});
