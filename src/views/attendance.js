import { h, mount, toast, empty, skeleton, downloadCsv, initials, confirmDialog, formDialog } from "../lib/dom.js";
import { state, roleOf } from "../lib/store.js";
import { watchStudents, watchAttendance, saveAttendanceDay, watchHolidays, addHoliday, removeHoliday, loadTerm, nationalHolidays, syncStudentAttendance, marksMask, watchAbsenceNotes } from "../lib/data.js";
import { classPicker, classLabel, input, select, friendlyAuthError } from "./common.js";
import { isEnrolled, readStudentFile } from "../lib/students.js";
import { parseDailyMarks, planDailyImport } from "../lib/attendanceImport.js";
import { SESSIONS, schoolDaysUpTo, dstr, parseD, addDays, todayStr, weekDates, currentWeekIndex, weekSummary, termSummary, sortStudents, dayPoints, isWeekend } from "../lib/attendance.js";
import { showDate, showLong } from "../lib/dates.js";
import { dateSelect } from "../lib/datepick.js";

let subs = [];
export function stopAttendance() { subs.forEach((f) => f?.()); subs = []; }
const AM = SESSIONS.AM, PM = SESSIONS.PM;

function ring(n, total, label) {
  const pct = total ? n / total : 0, r = 20, c = 2 * Math.PI * r;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("viewBox", "0 0 48 48"); svg.setAttribute("class", "ring"); svg.setAttribute("aria-hidden", "true");
  for (const [cls, dash] of [["ring-bg", c], ["ring-fg", c * pct]]) { const k = document.createElementNS("http://www.w3.org/2000/svg", "circle"); k.setAttribute("cx", 24); k.setAttribute("cy", 24); k.setAttribute("r", r); k.setAttribute("class", cls); k.setAttribute("stroke-dasharray", `${dash} ${c}`); svg.append(k); }
  return h("div", { class: "ringcard" }, svg, h("div", {}, h("div", { class: "muted" }, label), h("div", { class: "big" }, n, h("span", { class: "muted" }, ` / ${total}`))));
}
const bar = (pct, label, low) => h("div", { class: "mini" }, h("div", { class: `bar${low ? " low" : ""}`, role: "img", "aria-label": `${Math.round(pct)} percent` }, h("span", { class: `w${Math.round(pct / 5) * 5}` })), h("span", {}, label));

export async function attendanceView(host, tab = "register") {
  stopAttendance();
  const admin = roleOf() === "owner" || roleOf() === "admin"; const s = state.school;
  const ui = { key: admin ? (localStorage.getItem("tb-att-class") || "") : state.profile.classTeacherKey, date: todayStr(), week: null, q: "" };
  if (!admin && !ui.key) return mount(host, h("h1", {}, "Attendance"), empty("No class assigned", "You are not a class teacher yet. Ask your school admin to assign you a class and arm."));
  const term = (await loadTerm(s.current.session, s.current.term).catch(() => null)) || {};
  const termStart = term.startDate, weeks = term.weeks || s.settings.weeks, atRisk = term.atRisk || s.settings.atRisk;
  const body = h("div", {}); const nav = h("div", { class: "subtabs", role: "tablist" }, [["register", "Register"], ["weekly", "Weekly"], ["term", "Term"], ["holidays", "Holidays"]].map(([id, l]) => h("a", { href: `#/${admin ? "admin" : "teacher"}/attendance/${id}`, role: "tab", "aria-selected": String(id === tab) }, l)));
  const picker = admin ? classPicker(s.structure, ui.key, { blank: "Choose a class" }) : null;
  if (picker) picker.addEventListener("change", () => { ui.key = picker.value; localStorage.setItem("tb-att-class", ui.key); load(); });
  mount(host, h("h1", {}, "Attendance"), picker ? h("div", { class: "toolbar" }, picker) : h("p", { class: "muted" }, classLabel(ui.key)), nav, body);
  if (tab === "holidays") return holidaysTab(body, admin);
  if (!termStart) return mount(body, empty("Set the term start date", admin ? "Open Setup and enter the term's start date (a Monday). Attendance weeks are counted from it." : "Your school admin needs to set the term start date first."));
  const data = { students: null, att: {}, hol: {}, notes: {} };
  ui.week = currentWeekIndex(termStart, weeks, todayStr());
  function load() {
    stopAttendance(); if (!ui.key) return mount(body, empty("Choose a class", "Pick a class and arm to open its register."));
    mount(body, skeleton(5));
    const end = dstr(addDays(parseD(termStart), weeks * 7));
    subs = [
      watchStudents((l) => { data.students = sortStudents((l || []).filter((x) => x.classKey === ui.key && isEnrolled(x))); draw(); }),
      watchAttendance(ui.key, termStart, end, (m) => { data.att = m || {}; draw(); }),
      watchHolidays((m) => { data.hol = m; draw(); }),
      watchAbsenceNotes(ui.key, (m) => { data.notes = m; draw(); }),
    ];
  }
  const hint = () => { const sync = document.getElementById("sync"); if (sync) sync.textContent = navigator.onLine ? "Synced" : "Offline"; };
  let timer; const marks = () => data.att;
  const dirty = new Set();
  function setMark(date, sid, sess, val) {
    dirty.add(sid); const day = (data.att[date] ||= {}); const m = (day[sid] ||= {}); if (val) m[sess] = true; else delete m[sess]; if (!m[AM] && !m[PM]) delete day[sid];
    clearTimeout(timer); timer = setTimeout(async () => {
      const ids = [...dirty]; dirty.clear();
      try {
        await saveAttendanceDay(ui.key, date, data.att[date] || {}, { session: s.current.session, term: s.current.term, class: ui.key.split("|")[0], arm: ui.key.split("|")[1] });
        // The student's own record (what a parent sees) follows the register.
        await syncStudentAttendance({ session: s.current.session, term: s.current.term, key: ui.key, date, changes: ids.map((studentId) => ({ studentId, mask: marksMask((data.att[date] || {})[studentId]) })), openDays: schoolDaysUpTo(termStart, weeks, data.hol, todayStr()) });
      } catch (e) { ids.forEach((x) => dirty.add(x)); toast(friendlyAuthError(e), "error"); } hint();
    }, 350);
  }
  function draw() {
    if (!data.students) return; const st = data.students;
    if (!st.length) return mount(body, empty("No students in this class", "Add students under Students, then come back."));
    if (tab === "register") return register(st); if (tab === "weekly") return weekly(st); return termTab(st);
  }
  function register(st) {
    const d = ui.date, day = data.att[d] || {}, hol = data.hol[d], weekend = isWeekend(parseD(d));
    const tally = (sess) => st.filter((x) => day[x.id]?.[sess]).length;
    const q = ui.q.toLowerCase(); const row = (x, i) => h("div", { class: "reg-row" }, h("span", { class: "reg-name" }, h("span", { class: "avatar", "aria-hidden": "true" }, initials(x.name)), h("span", { class: "reg-text" }, `${i + 1}. ${x.name}`, data.notes[`${x.id}_${d}`] ? h("small", { class: "pnote" }, `Parent note: ${data.notes[`${x.id}_${d}`].reason}`) : null)),
      [AM, PM].map((sess) => h("label", { class: "swc" }, h("span", { class: "sr" }, `${x.name} ${sess === AM ? "AM" : "PM"}`), h("span", { class: "sw" }, h("input", { type: "checkbox", checked: Boolean(day[x.id]?.[sess]), disabled: Boolean(hol) || weekend, onchange: (e) => { setMark(d, x.id, sess, e.target.checked); draw(); } }), h("i", {})), h("span", { class: "swl", "aria-hidden": "true" }, sess === AM ? "AM" : "PM"))));
    const grp = (g, title) => { const l = st.filter((x) => x.gender === g); const vis = l.filter((x) => !q || x.name.toLowerCase().includes(q)); return l.length ? [h("h2", {}, title, h("span", { class: "count" }, l.length)), h("div", { class: "reg-list" }, vis.map((x) => row(x, l.indexOf(x))))] : null; };
    const dateIn = dateSelect({ id: "rd", label: "Register date", value: d, from: new Date().getFullYear() - 1, to: new Date().getFullYear() + 1 }); dateIn.addEventListener("change", () => { if (dateIn.value) { ui.date = dateIn.value; draw(); } });
    const restore = (prev) => { st.forEach((x) => [AM, PM].forEach((sess) => setMark(d, x.id, sess, Boolean(prev[x.id]?.[sess])))); draw(); };
    const withUndo = (msg, change) => { const prev = JSON.parse(JSON.stringify(day)); change(); draw(); toast(msg, "ok", { label: "Undo", onclick: () => restore(prev) }); };
    const setAll = (sess, v) => withUndo(`Marked all ${sess === AM ? "AM" : "PM"} present`, () => st.forEach((x) => setMark(d, x.id, sess, v)));
    const allPresent = () => withUndo("Marked everyone present, AM and PM", () => st.forEach((x) => [AM, PM].forEach((sess) => setMark(d, x.id, sess, true))));
    const marked = st.filter((x) => day[x.id]?.[AM] || day[x.id]?.[PM]).length;
    const closed = Boolean(hol) || weekend;
    mount(body, h("div", { class: "datebar" }, h("button", { class: "btn btn-icon", "aria-label": "Previous day", onclick: () => { ui.date = dstr(addDays(parseD(d), -1)); draw(); } }, "‹"), h("div", { class: "datebox" }, showLong(d)), h("button", { class: "btn btn-icon", "aria-label": "Next day", onclick: () => { ui.date = dstr(addDays(parseD(d), 1)); draw(); } }, "›"), dateIn, d === todayStr() ? null : h("button", { class: "btn btn-sm", onclick: () => { ui.date = todayStr(); draw(); } }, "Back to today")),
      h("p", { class: "muted" }, `Week ${currentWeekIndex(termStart, weeks, d)} of ${weeks} · ${st.length} students · `, h("span", { id: "sync", class: "chip" }, navigator.onLine ? "Synced" : "Offline")),
      hol ? h("p", { class: "banner banner-info" }, `Holiday${hol.label ? ": " + hol.label : ""}. No register today.`) : weekend ? h("p", { class: "banner banner-info" }, "Weekend. No register today.") : null,
      closed ? null : h("div", { class: "rings" }, ring(tally(AM), st.length, "AM present"), ring(tally(PM), st.length, "PM present")),
      closed ? null : h("p", { class: "reg-progress", role: "status" }, h("strong", {}, `${marked} of ${st.length}`), " students marked today", marked === st.length ? " (complete)" : ""),
      h("div", { class: "toolbar" }, h("button", { class: "btn btn-sm btn-primary", disabled: Boolean(hol) || weekend, onclick: allPresent }, "Mark all present"), h("button", { class: "btn btn-sm", disabled: Boolean(hol) || weekend, onclick: () => setAll(AM, true) }, "All AM"), h("button", { class: "btn btn-sm", disabled: Boolean(hol) || weekend, onclick: () => setAll(PM, true) }, "All PM"),
        h("button", { class: "btn btn-sm btn-danger-quiet", disabled: Boolean(hol) || weekend, onclick: async () => { if (await confirmDialog({ title: "Clear this day?", body: "All AM and PM marks for this date will be removed.", confirmLabel: "Clear day", danger: true })) withUndo("Day cleared", () => st.forEach((x) => { setMark(d, x.id, AM, false); setMark(d, x.id, PM, false); })); } }, "Clear day")),
      h("input", { type: "search", placeholder: "Search students", "aria-label": "Search students", value: ui.q, oninput: (e) => { ui.q = e.target.value; const pos = e.target.selectionStart; draw(); const n = body.querySelector("input[type=search]"); n.focus(); n.setSelectionRange(pos, pos); } }),
      grp("M", "Males"), grp("F", "Females"));
  }
  function weekly(st) {
    const sum = weekSummary({ students: st, attendance: data.att, holidays: data.hol, termStart, week: ui.week, today: todayStr() }); const wd = weekDates(termStart, ui.week);
    const sel = select(Array.from({ length: weeks }, (_, i) => { const w = weekDates(termStart, i + 1); return [String(i + 1), `Week ${i + 1} (${showDate(w[0]).slice(0, 5)} – ${showDate(w[4]).slice(0, 5)})`]; }), String(ui.week), { "aria-label": "Week", onchange: (e) => { ui.week = +e.target.value; draw(); } });
    const csv = [["#", "Gender", "Name", "Points", "Max", "Percent"]]; const grp = (g, t) => { const rows = sum.groups[g].map(({ st: x, pts, pct }, i) => { csv.push([i + 1, t, x.name, pts, sum.maxPts, pct + "%"]); return h("tr", {}, h("td", {}, i + 1), h("td", {}, x.name), h("td", {}, bar(pct, `${pts}/${sum.maxPts}`, pct < atRisk))); }); return [h("h2", {}, t), h("div", { class: "table-wrap" }, h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "#"), h("th", {}, "Name"), h("th", {}, "Attendance"))), h("tbody", {}, rows)))]; };
    mount(body, h("div", { class: "toolbar" }, h("button", { class: "btn btn-icon", "aria-label": "Previous week", disabled: ui.week <= 1, onclick: () => { ui.week--; draw(); } }, "‹"), sel, h("button", { class: "btn btn-icon", "aria-label": "Next week", disabled: ui.week >= weeks, onclick: () => { ui.week++; draw(); } }, "›")),
      h("div", { class: "table-wrap" }, h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "Day"), h("th", {}, "AM"), h("th", {}, "PM"), h("th", {}, "Total"))),
        h("tbody", {}, sum.days.map((x) => h("tr", {}, h("th", { scope: "row" }, showDate(x.ds).slice(0, 5) + " " + parseD(x.ds).toLocaleDateString("en-GB", { weekday: "short" })), x.kind === "holiday" ? h("td", { colspan: 3 }, h("span", { class: "tag" }, "Holiday" + (x.label ? ": " + x.label : ""))) : x.kind === "future" ? h("td", { colspan: 3, class: "muted" }, "Not yet") : [h("td", {}, x.m), h("td", {}, x.a), h("td", {}, x.m + x.a)]))),
        h("tfoot", {}, h("tr", {}, h("th", {}, "Week total"), h("td", {}, sum.wkM), h("td", {}, sum.wkA), h("td", {}, sum.actual))))),
      h("div", { class: "stats" }, h("div", { class: "stat" }, h("div", { class: "v" }, sum.schoolDays), h("div", { class: "l" }, "School days")), h("div", { class: "stat" }, h("div", { class: "v" }, sum.pct.toFixed(1) + "%"), h("div", { class: "l" }, "Week attendance"))),
      h("div", { class: "toolbar" }, h("h2", {}, "Per student"), h("button", { class: "btn btn-sm", onclick: () => downloadCsv(`week-${ui.week}-attendance.csv`, csv) }, "Export CSV")), grp("M", "Males"), grp("F", "Females"));
  }
  /** Admin tool: loads a daily marks file from the older attendance app into this class's register. Existing days are never overwritten. */
  function importDialog(st) {
    formDialog("Import daily marks", (close) => {
      const out = h("div", { role: "status" }); const file = h("input", { type: "file", accept: ".csv,.xlsx,.xls", "aria-label": "Daily marks file" }); const go = h("button", { class: "btn btn-primary", type: "button", disabled: true }, "Import");
      let plan = null;
      file.onchange = async () => {
        plan = null; go.disabled = true; if (!file.files[0]) return;
        try {
          const parsed = parseDailyMarks(await readStudentFile(file.files[0]));
          if (parsed.error) return mount(out, h("p", { class: "banner banner-err" }, parsed.error));
          plan = planDailyImport({ parsed, roster: st, existing: { att: data.att, hol: data.hol }, termStart, weeks });
          const sk = plan.skipped;
          mount(out, h("p", {}, `Class: ${classLabel(ui.key)} · ${s.current.session}, ${["", "1st", "2nd", "3rd"][s.current.term]} term.`),
            h("ul", {}, h("li", {}, `${plan.matched} of ${plan.rosterSize} students found in the file.`), h("li", {}, `${plan.dates.length} school days will be added${plan.dates.length ? ` (${plan.dates[0]} to ${plan.dates[plan.dates.length - 1]})` : ""}.`), h("li", {}, `${plan.holidays.length} holidays will be added.`),
              sk.existing.length ? h("li", {}, `${sk.existing.length} days already have marks and are left as they are.`) : null, sk.outside.length ? h("li", {}, `${sk.outside.length} days are outside the term, on weekends or have no marks, and are skipped.`) : null, parsed.bad ? h("li", {}, `${parsed.bad} unreadable rows were ignored.`) : null),
            plan.unmatched.length ? h("p", { class: "banner banner-info" }, `Not found in this class, so not imported: ${plan.unmatched.join(", ")}.`) : null);
          go.disabled = !plan.dates.length && !plan.holidays.length;
        } catch (e) { mount(out, h("p", { class: "banner banner-err" }, `Could not read the file: ${friendlyAuthError(e)}`)); }
      };
      go.onclick = async () => {
        if (!plan) return; file.disabled = go.disabled = true; let done = 0;
        try {
          const hol = { ...data.hol }; for (const x of plan.holidays) { await addHoliday(x.date, x.label); hol[x.date] = { label: x.label }; }
          const openDays = schoolDaysUpTo(termStart, weeks, hol, todayStr()); const meta = { session: s.current.session, term: s.current.term, class: ui.key.split("|")[0], arm: ui.key.split("|")[1] };
          for (const date of plan.dates) {
            await saveAttendanceDay(ui.key, date, plan.newDays[date], meta);
            await syncStudentAttendance({ session: s.current.session, term: s.current.term, key: ui.key, date, changes: Object.entries(plan.newDays[date]).map(([studentId, m]) => ({ studentId, mask: marksMask(m) })), openDays });
            done++; mount(out, h("p", {}, `Importing… ${done} of ${plan.dates.length} days`));
          }
          mount(out, h("p", { class: "banner banner-info" }, `Done. ${done} days and ${plan.holidays.length} holidays imported.`)); toast("Attendance imported"); go.hidden = true;
        } catch (e) { mount(out, h("p", { class: "banner banner-err" }, `Stopped after ${done} days: ${friendlyAuthError(e)}. Choose the file again and import; days already saved are skipped.`)); file.disabled = false; }
      };
      return h("div", {}, h("p", {}, "Choose the daily marks file exported from the older attendance app. Students are matched by name within this class."), file, out, h("div", { class: "stack-row" }, go, h("button", { class: "btn btn-quiet", type: "button", onclick: () => close() }, "Close")));
    });
  }
  function termTab(st) {
    const t = termSummary({ students: st, attendance: data.att, holidays: data.hol, termStart, weeks, today: todayStr(), atRiskBelow: atRisk }); const csv = [["#", "Gender", "Name", "Times present", "Times school opened", "Percent"]];
    // Males and females are listed separately, each with its own total.
    const grp = (g, title) => {
      const part = t.groups[g]; if (!part.rows.length) return null;
      const rows = part.rows.map(({ st: x, pts, pct }, i) => { csv.push([i + 1, title, x.name, pts, t.maxPts, pct.toFixed(1) + "%"]); return h("tr", {}, h("td", {}, i + 1), h("td", {}, x.name, pct >= 99.5 ? h("span", { class: "tag tag-ok" }, "★ 100%") : pct < atRisk ? h("span", { class: "tag tag-err" }, "At risk") : null), h("td", {}, h("div", { class: "att-count" }, `${pts} / ${t.maxPts}`), bar(pct, pct.toFixed(1) + "%", pct < atRisk))); });
      return [h("h2", {}, `${title} (${part.rows.length})`), h("div", { class: "table-wrap" }, h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, "#"), h("th", {}, "Name"), h("th", {}, "Present / Opened"))), h("tbody", {}, rows), h("tfoot", {}, h("tr", {}, h("th", { colspan: 2 }, `${title} total`), h("td", {}, `${part.actual} / ${part.expected} (${part.pct.toFixed(1)}%)`)))))];
    };
    const males = grp("M", "Males"), females = grp("F", "Females");
    const line = (a, e, p) => `${a} / ${e} (${p.toFixed(1)}%)`;
    for (const [label, r] of [["Males total", t.groups.M], ["Females total", t.groups.F], ["Grand total", { actual: t.grandActual, expected: t.grandExpected, pct: t.grandPct }]]) csv.push(["", "", label, r.actual, r.expected, r.pct.toFixed(1) + "%"]);
    const wholeClass = t.rows.length ? [h("h2", {}, "Whole class"), h("div", { class: "table-wrap" }, h("table", {}, h("tbody", {}, [["Males", t.groups.M], ["Females", t.groups.F]].map(([l, r]) => h("tr", {}, h("th", { scope: "row" }, l), h("td", {}, line(r.actual, r.expected, r.pct))))), h("tfoot", {}, h("tr", {}, h("th", { scope: "row" }, "Grand total"), h("td", {}, line(t.grandActual, t.grandExpected, t.grandPct))))))] : null;
    mount(body, h("div", { class: "stats" }, h("div", { class: "stat" }, h("div", { class: "v" }, t.schoolDays), h("div", { class: "l" }, "School days")), h("div", { class: "stat" }, h("div", { class: "v" }, t.maxPts), h("div", { class: "l" }, "Times school opened")), h("div", { class: "stat" }, h("div", { class: "v" }, t.grandPct.toFixed(0) + "%"), h("div", { class: "l" }, "Class average")), h("div", { class: "stat" }, h("div", { class: "v" }, t.atRisk), h("div", { class: "l" }, `Below ${atRisk}%`))),
      h("p", { class: "muted" }, `School days so far: ${t.schoolDays} (weekends and holidays excluded, future dates not counted).`), h("div", { class: "toolbar" }, h("button", { class: "btn btn-sm", onclick: () => downloadCsv("term-attendance.csv", csv) }, "Export CSV"), admin ? h("button", { class: "btn btn-sm", onclick: () => importDialog(st) }, "Import daily marks") : null),
      males, females, wholeClass);
  }
  load();
}

async function holidaysTab(body, admin) {
  const date = dateSelect({ id: "hd", label: "Holiday date", from: new Date().getFullYear() - 1, to: new Date().getFullYear() + 2, order: "asc" }); const why = input({ placeholder: "Reason (optional)", "aria-label": "Reason" }); let hol = {}; const list = h("div", {});
  const draw = () => mount(list, Object.keys(hol).sort().length ? h("div", { class: "list" }, Object.keys(hol).sort().map((d) => h("div", { class: "row-card" }, h("div", {}, h("strong", {}, showLong(d)), h("div", { class: "hint" }, hol[d].label || "")), admin ? h("button", { class: "btn btn-sm btn-danger-quiet", onclick: () => removeHoliday(d).catch((e) => toast(friendlyAuthError(e), "error")) }, "Remove") : null))) : empty("No holidays", "Holidays are not counted as school days."));
  subs.push(watchHolidays((m) => { hol = m; draw(); }));
  const nat = h("div", {});
  if (admin) nationalHolidays().then((l) => { const todo = l.filter((x) => !hol[x.date]); if (todo.length) mount(nat, h("div", { class: "banner banner-info" }, h("p", {}, `${todo.length} national public holiday(s) published by the platform.`), h("button", { class: "btn btn-sm", onclick: async () => { for (const x of todo) await addHoliday(x.date, x.reason); toast("Added"); } }, "Accept all"))); });
  mount(body, admin ? h("div", { class: "card" }, h("h2", {}, "Add a holiday"), h("div", { class: "filters" }, date, why, h("button", { class: "btn btn-primary", onclick: async () => { const d = date.value; if (!d) return toast("Choose the day, month and year", "error"); try { await addHoliday(d, why.value.trim()); date.value = ""; why.value = ""; } catch (e) { toast(friendlyAuthError(e), "error"); } } }, "Add holiday"))) : null, nat, list);
}
