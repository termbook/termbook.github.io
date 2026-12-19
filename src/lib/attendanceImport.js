/** Reads a daily-marks file (Date, Name, Gender, AM, PM, Note) exported from the older attendance app and plans how it fits a Termbook class. */
import { normName } from "./students.js";
import { addDays, dstr, parseD, isWeekend } from "./attendance.js";

const tokens = (n) => normName(n).split(" ").sort().join(" ");
const yes = (v) => v === 1 || v === true || /^(1|y|yes|true|present|p)$/i.test(String(v ?? "").trim());
const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** rows: array of arrays with a header row. Returns { days: {date: [{name, am, pm}]}, holidays: [{date, label}], bad } or { error }. */
export function parseDailyMarks(rows) {
  const head = (rows[0] || []).map((x) => String(x).trim().toLowerCase());
  const [d, n, am, pm, note] = ["date", "name", "am", "pm", "note"].map((k) => head.indexOf(k));
  if (d < 0 || n < 0 || am < 0 || pm < 0) return { error: "This is not a daily marks file. It needs the columns Date, Name, AM and PM. Use Export daily marks in the old attendance app." };
  const days = {}, holidays = []; let bad = 0;
  for (const r of rows.slice(1)) {
    const date = String(r[d] ?? "").trim(), name = String(r[n] ?? "").trim();
    if (!ISO.test(date) || !name) { if (date || name) bad++; continue; }
    if (name.toUpperCase() === "HOLIDAY") { holidays.push({ date, label: String(r[note] ?? "").trim() }); continue; }
    (days[date] ||= []).push({ name, am: yes(r[am]), pm: yes(r[pm]) });
  }
  return { days, holidays, bad };
}

/**
 * parsed: output of parseDailyMarks. roster: the class's enrolled students. existing: { att: {date: marks}, hol: {date: ...} }.
 * Days that already hold marks are never overwritten.
 */
export function planDailyImport({ parsed, roster, existing, termStart, weeks }) {
  const byKey = new Map(); const dup = new Set();
  for (const s of roster) { const k = tokens(s.name); if (byKey.has(k)) dup.add(k); byKey.set(k, s); }
  const last = dstr(addDays(parseD(termStart), weeks * 7 - 1));
  const unmatched = new Set(); const matched = new Set(); const newDays = {}; const skipped = { outside: [], existing: [] };
  for (const date of Object.keys(parsed.days).sort()) {
    if (date < termStart || date > last || isWeekend(parseD(date))) { skipped.outside.push(date); continue; }
    if (Object.values(existing.att[date] || {}).some((m) => m?.morning || m?.afternoon)) { skipped.existing.push(date); continue; }
    const marks = {};
    for (const { name, am, pm } of parsed.days[date]) {
      const k = tokens(name), stu = byKey.get(k);
      if (!stu || dup.has(k)) { unmatched.add(name); continue; }
      matched.add(stu.id); if (am || pm) marks[stu.id] = { ...(am ? { morning: true } : {}), ...(pm ? { afternoon: true } : {}) };
    }
    if (Object.keys(marks).length) newDays[date] = marks; else skipped.outside.push(date);
  }
  const holidays = parsed.holidays.filter((h) => h.date >= termStart && h.date <= last && !existing.hol[h.date]);
  return { newDays, dates: Object.keys(newDays).sort(), holidays, skipped, matched: matched.size, rosterSize: roster.length, unmatched: [...unmatched].sort() };
}
