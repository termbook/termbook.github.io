/** School calendar: dated events (terms, open days, breaks, vacations...). Stored in schools/{id}/events/{id}. */
import { db, auth } from "./firebase.js";
import { effectiveSchoolId } from "./store.js";
import { collection, doc, getDocs, setDoc, deleteDoc, query, limit, serverTimestamp } from "firebase/firestore";

export const KINDS = { term: "Term", open: "Open day", break: "Mid-term break", vacation: "Vacation", event: "Event" };
const c = (sid) => collection(db, `schools/${sid || effectiveSchoolId()}/events`);
const ref = (id, sid) => doc(db, `schools/${sid || effectiveSchoolId()}/events/${id}`);

// Ready-made session calendars, offered only to schools in that state. A school in another state adds its own dates.
/** Oyo State Ministry of Education circular of 19 August 2026: 2026/2027 session calendar for public and private schools. */
export const OYO_2026_2027 = [
  ["1st Term resumption", "term", "2026-09-14", "2026-12-11", "13 weeks"],
  ["1st Term Open Day", "open", "2026-10-28"],
  ["1st Term mid-term break", "break", "2026-10-29", "2026-10-30"],
  ["Vacation after 1st Term", "vacation", "2026-12-14", "2027-01-01", "3 weeks"],
  ["2nd Term resumption", "term", "2027-01-04", "2027-04-02", "13 weeks"],
  ["2nd Term Open Day", "open", "2027-02-17"],
  ["2nd Term mid-term break", "break", "2027-02-18", "2027-02-19"],
  ["Vacation after 2nd Term", "vacation", "2027-04-05", "2027-04-23", "3 weeks"],
  ["3rd Term resumption", "term", "2027-04-26", "2027-07-30", "14 weeks"],
  ["3rd Term Open Day", "open", "2027-06-09"],
  ["3rd Term mid-term break", "break", "2027-06-10", "2027-06-11"],
  ["Long vacation", "vacation", "2027-08-02", "2027-09-10", "6 weeks"],
  ["2027/2028 session: 1st Term begins", "term", "2027-09-13"],
].map(([title, kind, start, end, note]) => ({ id: `oyo2627-${start}-${kind}`, title, kind, start, end: end || "", note: note || "Oyo State calendar", source: "oyo-2026-2027" }));

/** Weekdays (Mon to Fri) between two YYYY-MM-DD dates, inclusive. Used to mark mid-term breaks as attendance holidays. */
export function weekdaysBetween(start, end) {
  const out = []; const e = new Date(`${end || start}T12:00:00Z`);
  for (let d = new Date(`${start}T12:00:00Z`); d <= e; d.setUTCDate(d.getUTCDate() + 1)) if (![0, 6].includes(d.getUTCDay())) out.push(d.toISOString().slice(0, 10));
  return out;
}
/** Events sorted by date, with "past / now / next" so the screen can highlight what is coming. */
export function arrange(list, today = new Date().toISOString().slice(0, 10)) {
  const sorted = [...list].sort((a, b) => a.start.localeCompare(b.start) || (a.end || a.start).localeCompare(b.end || b.start));
  const next = sorted.find((e) => e.start > today);
  return sorted.map((e) => ({ ...e, state: (e.end || e.start) < today ? "past" : e.start <= today ? "now" : e === next ? "next" : "later" }));
}
/** "Mon 14 Sep 2026" or "Thu 29 Oct to Fri 30 Oct 2026". */
export function rangeText(start, end) {
  const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const f = (s, y) => { const d = new Date(`${s}T12:00:00Z`); return `${DAY[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}${y ? ` ${d.getUTCFullYear()}` : ""}`; };
  if (!end || end === start) return f(start, true);
  return start.slice(0, 4) === end.slice(0, 4) ? `${f(start)} to ${f(end, true)}` : `${f(start, true)} to ${f(end, true)}`;
}

export const listEvents = async (sid) => (await getDocs(query(c(sid), limit(300)))).docs.map((x) => ({ id: x.id, ...x.data() }));
export const saveEvent = (e, sid) => setDoc(ref(e.id || crypto.randomUUID(), sid), { title: e.title, kind: e.kind || "event", start: e.start, end: e.end || "", note: e.note || "", ...(e.source ? { source: e.source } : {}), createdBy: auth.currentUser.uid, createdAt: serverTimestamp() });
export const removeEvent = (id, sid) => deleteDoc(ref(id, sid));
/** Adds a ready-made calendar. Safe to run twice: each entry has a fixed id. */
export const seedCalendar = (list, sid) => Promise.all(list.map((e) => saveEvent(e, sid)));
