/**
 * Plans a score import from a spreadsheet table (array of rows). Pure: no network, so it is unit-tested.
 * Headings (first row that has a Name column): Name, Class (optional), Arm (optional), 1st Test, 2nd Test, 3rd Test or Open day, Exam.
 * A blank cell leaves the saved score untouched. Rows for other classes or arms are skipped, so one file can hold several classes.
 */
import { normName } from "./students.js";

const NAME_RE = /^(full ?name|name|student( name)?)$/i;
export const SCORE_COLS = [
  ["a", /^(1st|first)[\s_-]*(test|ca)$/i],
  ["b", /^(2nd|second)[\s_-]*(test|ca)$/i],
  ["c", /^(3rd|third)[\s_-]*(test|ca)$|^open[\s_-]*day$|^class[\s_-]*exercise$/i],
  ["e", /^exam$/i],
];
export const SCORE_LABEL = { a: "1st test", b: "2nd test", c: "3rd test / open day", e: "Exam" };
const tidy = (v) => String(v ?? "").toUpperCase().replace(/\s+/g, "");
/** Names match whatever the word order, spacing or capitals ("OJO Abdullahi Ademola" = "Ademola Ojo Abdullahi"). */
const tokenKey = (n) => normName(n).replace(/[^A-Z0-9 -]/g, "").split(" ").filter(Boolean).sort().join(" ");

export function planScoreImport(table, roster, { cls, arm, weights }) {
  const head = table.findIndex((r) => r.some((c) => NAME_RE.test(String(c).trim())));
  if (head < 0) return { error: "The first row of the file needs a Name column." };
  const cols = {}; let nameCol = -1, classCol = -1, armCol = -1;
  table[head].forEach((c, i) => {
    const t = String(c).trim();
    if (nameCol < 0 && NAME_RE.test(t)) { nameCol = i; return; }
    if (/^class$/i.test(t)) { classCol = i; return; }
    if (/^(arm|section)$/i.test(t)) { armCol = i; return; }
    for (const [k, re] of SCORE_COLS) if (!(k in cols) && re.test(t)) cols[k] = i;
  });
  if (!Object.keys(cols).length) return { error: "No score columns found. Use the headings 1st Test, 2nd Test, 3rd Test and Exam." };

  const exact = new Map(), loose = new Map();
  for (const s of roster) for (const [m, k] of [[exact, normName(s.name)], [loose, tokenKey(s.name)]]) m.set(k, m.has(k) ? null : s); // null = two students share the name
  const todo = [], missing = [], bad = [], ambiguous = [], seen = new Set(); let other = 0;
  for (const r of table.slice(head + 1)) {
    const raw = String(r[nameCol] ?? "").trim(); if (!raw) continue;
    if ((classCol >= 0 && tidy(r[classCol]) && tidy(r[classCol]) !== tidy(cls)) || (armCol >= 0 && tidy(r[armCol]) && tidy(r[armCol]) !== tidy(arm))) { other++; continue; }
    let stu = exact.get(normName(raw)); if (stu === undefined) stu = loose.get(tokenKey(raw));
    if (stu === null) { ambiguous.push(raw); continue; }
    if (!stu) { missing.push(raw); continue; }
    if (seen.has(stu.id)) { bad.push(`${raw}: listed more than once, the later row is ignored`); continue; }
    seen.add(stu.id);
    const vals = {};
    for (const [k, i] of Object.entries(cols)) {
      const v = r[i]; if (v === "" || v === undefined || v === null) continue;
      const n = Number(typeof v === "string" ? v.trim() : v);
      if (typeof v === "string" && v.trim() === "") continue;
      if (!Number.isFinite(n) || n < 0 || n > weights[k]) { bad.push(`${raw}: ${SCORE_LABEL[k]} "${v}" (must be 0 to ${weights[k]})`); continue; }
      vals[k] = n;
    }
    if (Object.keys(vals).length) todo.push({ stu, vals });
  }
  return { todo, missing, bad, ambiguous, other };
}
