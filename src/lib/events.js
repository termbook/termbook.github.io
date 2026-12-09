/** School calendar: dated events (terms, open days, breaks, vacations...). Stored in schools/{id}/events/{id}. */
import { db, auth } from "./firebase.js";
import { effectiveSchoolId } from "./store.js";
import { collection, doc, getDocs, setDoc, deleteDoc, query, limit, serverTimestamp } from "firebase/firestore";

export const KINDS = { term: "Term", open: "Open day", break: "Mid-term break", vacation: "Vacation", event: "Event" };
const c = (sid) => collection(db, `schools/${sid || effectiveSchoolId()}/events`);
const ref = (id, sid) => doc(db, `schools/${sid || effectiveSchoolId()}/events/${id}`);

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
