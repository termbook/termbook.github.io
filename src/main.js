import { h, mount, empty } from "./lib/dom.js";
import { configured, auth } from "./lib/firebase.js";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { state, roleOf } from "./lib/store.js";
import { APP_NAME } from "./lib/config.js";
import { loadProfile, loadSchool, syncPublicDirectory, tryBootstrapOwner } from "./lib/data.js";
import { icon } from "./lib/icons.js";
import { authView, forgotView, verifyView, waitingView, onboardingView } from "./views/auth.js";
import { teacherHomeView } from "./views/teacherHome.js";
import { overviewView, teachersView, setupView } from "./views/admin.js";
import { studentsView, stopStudents } from "./views/students.js";
import { attendanceView, stopAttendance } from "./views/attendance.js";
import { scoresView, stopScores } from "./views/scores.js";
import { reportsView, stopReports } from "./views/reports.js";
import { parentView } from "./views/parent.js";
import { calendarView } from "./views/calendar.js";
import { progressView } from "./views/progress.js";
import { ownerSchoolsView, auditView, ownerSettingsView } from "./views/owner.js";

// [href, label, icon, group]. Groups label the sidebar sections on larger screens.
const NAV = {
  owner: [["#/owner/schools", "Schools", "school", "Platform"], ["#/owner/audit", "Audit", "log", "Platform"], ["#/owner/settings", "Settings", "gear", "Platform"]],
  admin: [["#/admin", "Overview", "home", "School"], ["#/admin/students", "Students", "people", "School"], ["#/admin/teachers", "Teachers", "teacher", "School"],
    ["#/admin/attendance", "Attendance", "check", "Teaching"], ["#/admin/scores", "Scores", "sheet", "Teaching"], ["#/admin/progress", "Progress", "chart", "Teaching"], ["#/admin/reports", "Reports", "report", "Teaching"], ["#/admin/calendar", "Calendar", "calendar", "Teaching"],
    ["#/admin/setup", "Setup", "gear", "Manage"], ["#/admin/audit", "Audit", "log", "Manage"]],
  teacher: [["#/teacher", "Today", "home", "Teaching"], ["#/teacher/attendance", "Attendance", "check", "Teaching"], ["#/teacher/scores", "Scores", "sheet", "Teaching"], ["#/teacher/progress", "Progress", "chart", "Teaching"], ["#/teacher/reports", "Reports", "report", "Teaching"], ["#/teacher/calendar", "Calendar", "calendar", "Teaching"], ["#/teacher/students", "Students", "people", "Class"]],
  parent: [["#/parent", "My children", "child", "Family"]],
};
const ROLE_LABEL = { owner: "Platform owner", admin: "School admin", teacher: "Teacher", parent: "Parent" };
const $ = (s) => document.querySelector(s); const view = $("#view"), shell = $("#shell");
function navRole() { return state.isOwner && state.schoolId ? "admin" : roleOf(); }
// Subject teachers do not see Reports; report cards belong to the class teacher of the class.
const navItems = (role) => (role === "teacher" && !state.profile?.classTeacherKey ? NAV.teacher.filter((n) => n[1] !== "Reports") : NAV[role] || []);
const initials = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((x) => x[0] || "").join("").toUpperCase();

function buildNav() {
  const items = navItems(navRole()); const more = items.length > 5; const tabs = more ? items.slice(0, 4) : items;
  const groups = [...new Set(items.map((n) => n[3]))];
  const side = groups.map((g) => h("div", { class: "nav-group" }, groups.length > 1 ? h("span", { class: "nav-label" }, g) : null, items.filter((n) => n[3] === g).map(([href, label, ic]) => h("a", { href }, icon(ic), h("span", {}, label)))));
  if (state.isOwner && state.schoolId) side.unshift(h("div", { class: "nav-group" }, h("a", { href: "#/owner/schools", onclick: () => { state.schoolId = null; state.school = null; buildNav(); } }, icon("back"), h("span", {}, "All schools"))));
  $("#side-nav").replaceChildren(...side);
  $("#tab-nav").replaceChildren(...tabs.map(([href, label, ic]) => h("a", { href }, icon(ic), h("span", {}, label))), more ? h("a", { href: "#/more" }, icon("grid"), h("span", {}, "More")) : null);
  // School card and user block in the sidebar.
  const sc = state.school; const ss = $("#side-school");
  if (sc) { ss.hidden = false; mount(ss, h("span", { class: "ss-logo", "aria-hidden": "true" }, sc.branding?.logo ? h("img", { src: sc.branding.logo, alt: "" }) : initials(sc.name)), h("span", { class: "ss-text" }, h("strong", {}, sc.name), sc.current ? h("small", {}, `${sc.current.session} · Term ${sc.current.term}`) : null)); } else ss.hidden = true;
  const p = state.profile; const teaches = p && (p.classTeacherKey || (p.assignmentsList || []).length);
  mount($("#side-foot"), h("div", { class: "me" }, h("span", { class: "avatar", "aria-hidden": "true" }, initials(p?.name || state.user?.email)), h("span", { class: "me-text" }, h("strong", {}, p?.name || state.user?.email || ""), h("small", {}, `${ROLE_LABEL[roleOf()] || ""}${roleOf() === "admin" && teaches ? " · also teaches" : ""}`))),
    h("button", { class: "btn btn-sm btn-ghost btn-block", type: "button", onclick: () => signOut(auth) }, icon("logout"), "Log out"));
}
function stopAll() { stopStudents(); stopAttendance(); stopScores(); stopReports(); }
function setBare(on) { shell.classList.toggle("bare", on); $("#signout").hidden = on; }

async function route() {
  stopAll(); const full = location.hash || "#/login"; const [, a, b, c] = full.split("/"); const path = `#/${a || ""}${b ? "/" + b : ""}`;
  if (!state.user) { setBare(true); document.title = APP_NAME; return mount(view, a === "register" ? authView("register") : a === "forgot" ? forgotView() : authView("login")); }
  if (!state.profile && !state.isOwner) return; // onboarding handled by boot
  const role = navRole(); const items = navItems(role);
  $("#school-name").textContent = state.school?.name || (state.isOwner ? "Platform owner" : "");
  if (full === "#/more") { $("#page-title").textContent = "More"; return mount(view, h("header", { class: "page-head" }, h("h1", {}, "More")), h("div", { class: "more-grid" }, items.map(([href, label, ic]) => h("a", { class: "more-tile", href }, icon(ic), h("span", {}, label))))); }
  if (!items.some((n) => n[0] === path)) { location.hash = items[0][0]; return; }
  document.querySelectorAll("#side-nav a,#tab-nav a").forEach((x) => { const on = x.getAttribute("href") === path; on ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"); });
  const title = items.find((n) => n[0] === path)?.[1] || APP_NAME; $("#page-title").textContent = title; document.title = `${title} | ${APP_NAME}`;
  view.classList.remove("enter"); void view.offsetWidth; view.classList.add("enter");
  try {
    if (role === "parent") return await parentView(view);
    if (state.isOwner && !state.schoolId) { if (b === "audit") return await auditView(view); if (b === "settings") return await ownerSettingsView(view); return await ownerSchoolsView(view, manageSchool); }
    const sec = b || ""; const tab = c;
    if (a === "teacher" && sec === "") return teacherHomeView(view);
    if (sec === "audit") return await auditView(view);
    if (a === "admin" || state.isOwner) { if (sec === "") return await overviewView(view); if (sec === "teachers") return await teachersView(view); if (sec === "setup") return await setupView(view); }
    if (sec === "students") return studentsView(view); if (sec === "attendance") return await attendanceView(view, tab || "register"); if (sec === "scores") return await scoresView(view); if (sec === "reports") return await reportsView(view); if (sec === "progress") return await progressView(view); if (sec === "calendar") return await calendarView(view);
  } catch (e) { console.error(e); mount(view, empty("Something went wrong", e?.message || "Try again.")); }
}
async function manageSchool(sc) { state.schoolId = sc.id; state.school = sc; buildNav(); location.hash = "#/admin"; route(); }

function initTheme() {
  const b = $("#theme"); const root = document.documentElement;
  const draw = () => { const dark = root.dataset.theme === "dark"; b.replaceChildren(icon(dark ? "sun" : "moon")); b.setAttribute("aria-pressed", String(dark)); b.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme"); };
  b.addEventListener("click", () => { const dark = root.dataset.theme !== "dark"; if (dark) root.dataset.theme = "dark"; else delete root.dataset.theme; try { localStorage.setItem("termbook-theme", dark ? "dark" : "light"); } catch { /* storage blocked */ } draw(); });
  draw();
}
async function boot() {
  initTheme();
  $("#signout").addEventListener("click", () => signOut(auth));
  const net = () => { const on = navigator.onLine; $("#net").dataset.offline = on ? "" : "1"; $("#net").setAttribute("aria-label", on ? "Online" : "Offline: changes are saved on this device and sync later"); $("#net").title = on ? "Online" : "Offline. Changes are saved on this device and sync later."; $("#net span").textContent = on ? "Online" : "Offline: saved on device"; }; addEventListener("online", net); addEventListener("offline", net); net();
  addEventListener("scroll", () => shell.classList.toggle("scrolled", window.scrollY > 4), { passive: true });
  if (!configured) { setBare(true); return mount(view, h("div", { class: "card authcard" }, h("h1", {}, "Not connected yet"), h("p", {}, "This copy of Termbook has no Firebase settings. Follow docs/FIREBASE_LOGIN_SETUP.md, add the six repository secrets, then run the deployment again."))); }
  addEventListener("hashchange", route);
  onAuthStateChanged(auth, async (user) => {
    Object.assign(state, { user, profile: null, school: null, isOwner: false, schoolId: null });
    if (!user) { setBare(true); return route(); }
    const passwordUser = user.providerData.every((p) => p.providerId === "password");
    if (passwordUser && !user.emailVerified) { setBare(true); return mount(view, verifyView(user, () => location.reload())); }
    try {
      let p = await loadProfile(user.uid);
      if (!p) { if (await tryBootstrapOwner(user)) p = await loadProfile(user.uid); }
      if (!p) { setBare(true); return mount(view, onboardingView(user, () => location.reload())); }
      state.profile = p; state.isOwner = p.role === "owner";
      if (p.role === "admin" && p.status !== "active") { setBare(true); return mount(view, waitingView("removed")); }
      if (p.role === "teacher" && p.status !== "active") { setBare(true); return mount(view, waitingView(p.status === "rejected" ? "rejected" : "pending")); }
      if ((p.role === "admin" || p.role === "teacher") && p.schoolId) state.school = await loadSchool(p.schoolId);
      if (p.role === "teacher" && state.school?.status === "pending") state.school.banner = true;
      if (p.role === "admin" && state.school) syncPublicDirectory(state.school).catch(() => {}); // keeps the class list new teachers see up to date
    } catch (e) { setBare(true); return mount(view, empty("Cannot load your account", e?.message || "Check your connection and try again.")); }
    setBare(false); buildNav(); if (!location.hash || /^#\/(login|register|forgot)/.test(location.hash)) location.hash = navItems(navRole())[0][0]; route();
  });
}
boot();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
