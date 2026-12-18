// Landing page behaviour. Everything here is progressive: the page reads fully without it.
const header = document.querySelector(".site-header");
const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
addEventListener("scroll", onScroll, { passive: true }); onScroll();

// Mobile menu
const menu = document.getElementById("menu"), links = document.getElementById("links");
const setMenu = (open) => { links.classList.toggle("open", open); menu.setAttribute("aria-expanded", String(open)); menu.setAttribute("aria-label", open ? "Close menu" : "Open menu"); };
menu.addEventListener("click", () => setMenu(!links.classList.contains("open")));
links.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && links.classList.contains("open")) { setMenu(false); menu.focus(); } });

// Active section in the header
const navLinks = [...links.querySelectorAll("a.link")];
const targets = navLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
if ("IntersectionObserver" in window && targets.length) {
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) navLinks.forEach((a) => (a.getAttribute("href") === "#" + en.target.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  }, { rootMargin: "-40% 0px -55% 0px" });
  targets.forEach((t) => io.observe(t));
}

// Tabs: any [data-tabs] container. Without this script every panel stays visible.
document.querySelectorAll("[data-tabs]").forEach((box) => {
  const list = box.querySelector('[role="tablist"]'); if (!list) return;
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
  const show = (i, focus) => {
    tabs.forEach((t, j) => { t.setAttribute("aria-selected", String(i === j)); t.tabIndex = i === j ? 0 : -1; panels[j].hidden = i !== j; });
    if (focus) tabs[i].focus();
  };
  list.hidden = false; box.classList.add("is-ready"); show(0);
  tabs.forEach((t, i) => t.addEventListener("click", () => show(i)));
  list.addEventListener("keydown", (e) => {
    const i = tabs.indexOf(document.activeElement); if (i < 0) return;
    const n = e.key === "ArrowRight" ? (i + 1) % tabs.length : e.key === "ArrowLeft" ? (i - 1 + tabs.length) % tabs.length : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : -1;
    if (n >= 0) { e.preventDefault(); show(n, true); }
  });
});

// Sample register: rings follow the toggles. Illustration only, nothing is saved.
const reg = document.getElementById("p-reg");
if (reg) {
  const boxes = (s) => [...reg.querySelectorAll(`input[data-s="${s}"]`)];
  const ring = (s) => {
    const all = boxes(s), n = all.filter((b) => b.checked).length;
    document.getElementById("ring-" + s).setAttribute("stroke-dasharray", `${(n / all.length) * 100} 100`);
    document.getElementById(`ring-${s}-t`).textContent = `${s.toUpperCase()} ${n} of ${all.length}`;
  };
  reg.addEventListener("change", (e) => { if (e.target.dataset.s) ring(e.target.dataset.s); });
  const all = document.getElementById("mark-am"); all.hidden = false;
  all.addEventListener("click", () => { boxes("am").forEach((b) => (b.checked = true)); ring("am"); });
}

// Sample score sheet: same default weights and grade boundaries as the app (10/10/10/70; 70 A, 60 B, 50 C, 45 D, 40 E, else F).
// This only demonstrates the idea. The real calculation lives in the app.
const GRADES = [[70, "A"], [60, "B"], [50, "C"], [45, "D"], [40, "E"], [0, "F"]];
document.querySelectorAll("[data-sc]").forEach((sc) => {
  const inputs = [...sc.querySelectorAll("input")], total = sc.querySelector("[data-total]"), chip = sc.querySelector("[data-grade]"), bar = sc.querySelector("[data-bar]"), err = sc.querySelector("[data-err]");
  const update = () => {
    let sum = 0, bad = false;
    for (const i of inputs) {
      const v = i.value === "" ? 0 : Number(i.value), ok = Number.isFinite(v) && v >= 0 && v <= Number(i.dataset.max);
      i.setAttribute("aria-invalid", String(!ok)); if (!ok) bad = true; else sum += v;
    }
    err.hidden = !bad;
    if (bad) { total.textContent = "–"; chip.textContent = "–"; chip.className = "gchip"; bar.value = 0; return; }
    const g = GRADES.find(([m]) => sum >= m)[1];
    total.textContent = String(sum); chip.textContent = g; chip.className = `gchip g-${g}`; bar.value = sum;
  };
  inputs.forEach((i) => i.addEventListener("input", update));
});

if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
