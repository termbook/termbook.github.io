/** School calendar: staff read it; the admin adds and removes dates. Mid-term breaks are also marked as holidays in the attendance register. */
import { h, mount, toast, empty, skeleton, field, formDialog, confirmDialog } from "../lib/dom.js";
import { roleOf, state } from "../lib/store.js";
import { addHoliday } from "../lib/data.js";
import { friendlyAuthError } from "./common.js";
import * as E from "../lib/events.js";

const isAdmin = () => roleOf() === "owner" || roleOf() === "admin";

export function calendarList(list, { canEdit, refresh }) {
  const items = E.arrange(list); if (!items.length) return empty("No dates yet", canEdit ? "Add the dates for terms, open days and breaks." : "The school has not published its calendar yet.");
  const label = { now: "On now", next: "Next up", past: "Done" };
  return h("div", { class: "cal" }, items.map((e) => h("article", { class: "calrow", "data-kind": e.kind, "data-state": e.state },
    h("div", { class: "calmark", "aria-hidden": "true" }), h("div", { class: "calbody" }, h("strong", {}, e.title), h("div", { class: "hint" }, E.rangeText(e.start, e.end), e.note ? ` · ${e.note}` : "")),
    h("div", { class: "calmeta" }, h("span", { class: "chip" }, E.KINDS[e.kind] || "Event"), label[e.state] ? h("span", { class: `chip st-${e.state}` }, label[e.state]) : null,
    canEdit ? h("button", { class: "btn btn-sm btn-danger-quiet", "aria-label": `Delete ${e.title}`, onclick: async () => { if (await confirmDialog({ title: "Delete this date?", confirmLabel: "Delete", danger: true })) { await E.removeEvent(e.id); refresh(); } } }, "Delete") : null))));
}

export async function calendarView(host) {
  mount(host, h("h1", {}, "School calendar"), skeleton(4)); const admin = isAdmin();
  const redraw = () => calendarView(host);
  try {
    const list = await E.listEvents();
    const offer = String(state.school?.state || "").toLowerCase().startsWith("oyo") && !E.OYO_2026_2027.every((o) => list.some((x) => x.id === o.id));
    mount(host, h("div", { class: "toolbar" }, h("h1", { class: "grow" }, "School calendar"), admin ? h("button", { class: "btn btn-primary", onclick: () => eventDialog(redraw) }, "Add a date") : null),
      admin && offer ? h("div", { class: "banner banner-info" }, h("p", {}, "Load the Oyo State Ministry of Education 2026/2027 session calendar (terms, open days, mid-term breaks and vacations). Mid-term break days are also marked as holidays in the attendance register."),
        h("button", { class: "btn btn-primary", onclick: async (ev) => { const b = ev.currentTarget; b.disabled = true; try { await E.seedCalendar(E.OYO_2026_2027); for (const e of E.OYO_2026_2027.filter((x) => x.kind === "break")) for (const d of E.weekdaysBetween(e.start, e.end)) await addHoliday(d, e.title); toast("Calendar loaded"); redraw(); } catch (err) { toast(friendlyAuthError(err), "error"); b.disabled = false; } } }, "Load the calendar")) : null,
      calendarList(list, { canEdit: admin, refresh: redraw }));
  } catch (e) { mount(host, h("h1", {}, "School calendar"), empty("Cannot load the calendar", friendlyAuthError(e))); }
}

function eventDialog(done) {
  formDialog("Add a date", (close) => {
    const out = h("p", { role: "alert", hidden: true }); const title = h("input", { id: "et", maxlength: 120 }), start = h("input", { id: "es", type: "date" }), end = h("input", { id: "ee", type: "date" }), note = h("input", { id: "en", maxlength: 160 });
    const kind = h("select", { id: "ek" }, Object.entries(E.KINDS).map(([v, l]) => h("option", { value: v, selected: v === "event" }, l)));
    return h("form", { novalidate: true, onsubmit: async (e) => { e.preventDefault(); if (!title.value.trim() || !start.value) { out.hidden = false; out.textContent = "Add a name and a start date."; return; } if (end.value && end.value < start.value) { out.hidden = false; out.textContent = "The end date is before the start date."; return; }
      try { await E.saveEvent({ title: title.value.trim(), kind: kind.value, start: start.value, end: end.value, note: note.value.trim() }); if (kind.value === "break") for (const d of E.weekdaysBetween(start.value, end.value)) await addHoliday(d, title.value.trim()); toast("Date added"); close(); done(); } catch (err) { out.hidden = false; out.textContent = friendlyAuthError(err); } } },
      field("What is happening", title), field("Type", kind), field("Starts", start), field("Ends (optional)", end, "Leave empty for a single day."), field("Note (optional)", note), out,
      h("div", { class: "stack-row" }, h("button", { class: "btn btn-primary", type: "submit" }, "Add"), h("button", { class: "btn", type: "button", onclick: () => close() }, "Cancel")));
  });
}

/** Read-only calendar panel. */
export async function calendarPanel(sid) {
  const wrap = h("div", {}, skeleton(3));
  try { mount(wrap, calendarList(await E.listEvents(sid), { canEdit: false })); } catch (e) { mount(wrap, empty("Cannot load", friendlyAuthError(e))); }
  return wrap;
}
