import { h, mount, empty } from "../lib/dom.js";
import { icon } from "../lib/icons.js";
import { state } from "../lib/store.js";
import { todayStr, parseD, isWeekend } from "../lib/attendance.js";
import { showLong } from "../lib/dates.js";
import { classLabel } from "./common.js";

/** Teacher "Today" screen. Built only from the teacher's own profile, so it adds no data reads and shows only what they already have access to. */
export function teacherHomeView(host) {
  const p = state.profile || {}, s = state.school || {}; const ct = p.classTeacherKey; const subjects = p.assignmentsList || [];
  const today = todayStr(); const weekend = isWeekend(parseD(today));
  const ctx = h("p", { class: "muted" }, `${showLong(today)} · ${s.current ? `${s.current.session}, Term ${s.current.term}` : ""}${s.name ? ` · ${s.name}` : ""}`);
  if (!ct && !subjects.length) return mount(host, h("h1", {}, "Today"), ctx, empty("Nothing assigned yet", "Ask your school admin to give you a class or subjects. They will show up here.", null, "teacher"));
  const tile = (ic, title, text, href, label) => h("section", { class: "card today-tile" }, h("span", { class: "empty-ic", "aria-hidden": "true" }, icon(ic)), h("div", {}, h("h2", {}, title), h("p", { class: "muted" }, text), h("a", { class: "btn btn-primary btn-sm", href }, label)));
  const tiles = [];
  if (ct) {
    tiles.push(tile("check", `Class register: ${classLabel(ct)}`, weekend ? "Today is a weekend. You can still open the register to check earlier days." : "Mark today's AM and PM attendance.", "#/teacher/attendance", "Open register"));
    tiles.push(tile("report", "Report cards", "Review comments and print report cards for your class.", "#/teacher/reports", "Open reports"));
  }
  if (subjects.length) tiles.push(h("section", { class: "card today-tile" }, h("span", { class: "empty-ic", "aria-hidden": "true" }, icon("sheet")), h("div", {}, h("h2", {}, "Score sheets"), h("p", { class: "muted" }, "Your subjects this term. Open Scores and pick one."), h("ul", { class: "today-list" }, subjects.map((a) => h("li", {}, h("strong", {}, a.subject), ` · ${classLabel(`${a.class}|${a.arm || ""}`)}`))), h("a", { class: "btn btn-primary btn-sm", href: "#/teacher/scores" }, "Enter scores"))));
  mount(host, h("h1", {}, "Today"), ctx, h("div", { class: "cards" }, tiles));
}
