/**
 * Small SVG charts with no library. Each chart scales to its container, uses the theme's chart colours (so light and
 * dark both work), has a title and a short summary for screen readers, a hover/tap tooltip on every point, and a
 * "Show the numbers" table so the data is always readable without the picture.
 */
const NS = "http://www.w3.org/2000/svg";
const S = (tag, attrs = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, String(v)); for (const k of kids) if (k) e.append(k); return e; };
const H = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k))); return e; };
const T = (text) => { const t = document.createElementNS(NS, "title"); t.textContent = text; return t; };
const txt = (s) => document.createTextNode(s);
export const fmt = (n) => (n === null || n === undefined || Number.isNaN(n) ? "–" : Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10));
const has = (v) => v !== null && v !== undefined && !Number.isNaN(v);
let uid = 0;

function table(headers, rows) {
  const d = H("details", "ch-data"); d.append(H("summary", "", "Show the numbers"));
  d.append(H("div", "table-wrap", H("table", "", H("thead", "", H("tr", "", headers.map((x) => H("th", "", x)))), H("tbody", "", rows.map((r) => H("tr", "", r.map((c, i) => (i === 0 ? H("th", "", fmt(c)) : H("td", "", fmt(c))))))))));
  return d;
}
/** Wraps the picture with its caption, legend, data table and a tooltip that reads each mark's <title>. */
function frame(title, svg, legend, dataTable, { note, sub, wide } = {}) {
  const wrap = H("figure", wide ? "chart wide" : "chart"); wrap.append(H("figcaption", "", title, sub ? H("small", "", sub) : null)); wrap.append(svg);
  if (legend?.length) wrap.append(H("div", "ch-legend", legend.map((l, i) => H("span", "", H("i", `ch-key s${l.cls ?? i}`), l.name))));
  if (note) wrap.append(H("p", "hint", note)); if (dataTable) wrap.append(dataTable);
  const tip = H("div", "ch-tip"); tip.setAttribute("aria-hidden", "true"); wrap.append(tip);
  const show = (e) => { const t = e.target.closest?.("[data-tip]"); if (!t || !wrap.contains(t)) return tip.classList.remove("on"); const r = t.getBoundingClientRect(), w = wrap.getBoundingClientRect(); tip.textContent = t.dataset.tip; tip.style.left = `${Math.min(w.width - 40, Math.max(40, r.left - w.left + r.width / 2))}px`; tip.style.top = `${r.top - w.top}px`; tip.classList.add("on"); };
  svg.addEventListener("pointerover", show); svg.addEventListener("pointerleave", () => tip.classList.remove("on"));
  return wrap;
}
/** Smooth (monotone) path through points, so lines never overshoot the data. */
function smooth(pts) {
  if (pts.length < 3) return pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const n = pts.length, dx = [], dy = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; dy[i] = pts[i + 1][1] - pts[i][1]; m[i] = dy[i] / dx[i]; }
  t[0] = m[0]; t[n - 1] = m[n - 2]; for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += ` C${(pts[i][0] + h).toFixed(1)} ${(pts[i][1] + t[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)} ${(pts[i + 1][1] - t[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)} ${pts[i + 1][1].toFixed(1)}`; }
  return d;
}

/**
 * labels: x categories. series: [{ name, values: [number|null], cls?, dash? }]. null leaves a gap.
 * reverse: smaller is higher up (class position, where 1 is best). The first series gets a soft area fill.
 */
export function lineChart({ title, labels, series, yMin = 0, yMax = 100, unit = "", reverse = false, summary = "", sub, wide }) {
  const W = 440, Ht = 220, L = 38, R = 14, Tp = 12, B = 30; const iw = W - L - R, ih = Ht - Tp - B; const gid = `g${++uid}`;
  const svg = S("svg", { viewBox: `0 0 ${W} ${Ht}`, class: "ch-svg", role: "img", "aria-label": `${title}. ${summary}` });
  const x = (i) => L + (labels.length === 1 ? iw / 2 : (iw * i) / (labels.length - 1)); const span = yMax - yMin || 1;
  const y = (v) => Tp + (reverse ? ((v - yMin) / span) * ih : ih - ((v - yMin) / span) * ih);
  const defs = S("defs"); svg.append(defs);
  for (let i = 0; i <= 4; i++) { const v = yMin + (span * i) / 4; svg.append(S("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: i === 0 && !reverse ? "ch-base" : "ch-grid" }), S("text", { x: L - 8, y: y(v) + 4, class: "ch-axis", "text-anchor": "end" }, txt(`${fmt(Math.round(v * 10) / 10)}${unit}`))); }
  labels.forEach((l, i) => svg.append(S("text", { x: x(i), y: Ht - 8, class: "ch-axis", "text-anchor": "middle" }, txt(l))));
  const dots = [];
  series.forEach((s, si) => {
    const pts = s.values.map((v, i) => (has(v) ? [x(i), y(v), v, labels[i]] : null)); const cls = `s${s.cls ?? si}`;
    const runs = []; let cur = []; pts.forEach((p) => { if (!p) { if (cur.length) runs.push(cur); cur = []; } else cur.push(p); }); if (cur.length) runs.push(cur);
    if (si === 0 && !reverse) {
      const g = S("linearGradient", { id: gid, x1: 0, x2: 0, y1: 0, y2: 1 }, S("stop", { offset: "0%", "stop-color": "currentColor", "stop-opacity": ".9" }), S("stop", { offset: "100%", "stop-color": "currentColor", "stop-opacity": "0" })); defs.append(g);
      runs.filter((r) => r.length > 1).forEach((r) => svg.append(S("path", { d: `${smooth(r)} L${r[r.length - 1][0].toFixed(1)} ${Tp + ih} L${r[0][0].toFixed(1)} ${Tp + ih} Z`, class: `ch-area ${cls}`, fill: `url(#${gid})`, style: `color:var(--c${s.cls ?? si})` })));
    }
    const d = runs.map(smooth).join(" ");
    if (d) svg.append(S("path", { d, class: `ch-line ${cls}${s.dash ? " dash" : ""}` }));
    pts.forEach((p) => { if (p) { const tip = `${s.name}, ${p[3]}: ${fmt(p[2])}${unit}`; dots.push(S("circle", { cx: p[0], cy: p[1], r: 4, class: `ch-dot ${cls}`, "data-tip": tip }, T(tip))); } });
  });
  dots.forEach((c) => svg.append(c));
  const nothing = series.every((s) => s.values.every((v) => !has(v)));
  if (nothing) svg.append(S("text", { x: W / 2, y: Ht / 2, class: "ch-empty", "text-anchor": "middle" }, txt("No data yet")));
  return frame(title, svg, series.length > 1 ? series.map((s, i) => ({ name: s.name, cls: s.cls ?? i })) : [], table(["", ...series.map((s) => s.name)], labels.map((l, i) => [l, ...series.map((s) => s.values[i])])), { sub, wide });
}

/**
 * Bars. items: [{ label, value, marker?, cls? }]. marker draws a tick (for example the class average) on the same bar.
 * horizontal suits long names such as subjects.
 */
export function barChart({ title, items, max = 100, unit = "", horizontal = false, summary = "", markerName = "Class average", valueName = "Value", color = 0, sub, wide }) {
  const hasMarker = items.some((i) => has(i.marker));
  const tbl = table(["", valueName, ...(hasMarker ? [markerName] : [])], items.map((i) => [i.label, i.value, ...(hasMarker ? [i.marker] : [])]));
  const legend = hasMarker ? [{ name: valueName, cls: color }, { name: markerName, cls: "m" }] : [];
  if (horizontal) {
    const W = 440, row = 30, L = 138, R = 40, Tp = 6; const Ht = Tp + items.length * row + 6; const iw = W - L - R;
    const svg = S("svg", { viewBox: `0 0 ${W} ${Math.max(Ht, 60)}`, class: "ch-svg", role: "img", "aria-label": `${title}. ${summary}` });
    items.forEach((it, i) => {
      const yy = Tp + i * row, w = Math.max(0, Math.min(1, (it.value ?? 0) / max)) * iw; const tip = `${it.label}: ${fmt(it.value)}${unit}`;
      svg.append(S("text", { x: L - 10, y: yy + 18, class: "ch-axis", "text-anchor": "end" }, txt(it.label.length > 22 ? `${it.label.slice(0, 22).trimEnd()}…` : it.label)), S("rect", { x: L, y: yy + 6, width: iw, height: 14, rx: 7, class: "ch-track" }), S("rect", { x: L, y: yy + 6, width: Math.max(w, has(it.value) && it.value > 0 ? 6 : 0), height: 14, rx: 7, class: `ch-bar s${it.cls ?? color}`, "data-tip": tip }, T(tip)), S("text", { x: L + iw + 8, y: yy + 18, class: "ch-val" }, txt(`${fmt(it.value)}${unit}`)));
      if (has(it.marker)) { const mx = L + Math.max(0, Math.min(1, it.marker / max)) * iw; const mt = `${markerName}: ${fmt(it.marker)}${unit}`; svg.append(S("line", { x1: mx, x2: mx, y1: yy + 2, y2: yy + 24, class: "ch-marker", "data-tip": mt }, T(mt))); }
    });
    return frame(title, svg, legend, tbl, { sub, wide });
  }
  const W = 440, Ht = 220, L = 34, R = 10, Tp = 18, B = 30; const iw = W - L - R, ih = Ht - Tp - B; const bw = Math.min(40, (iw / Math.max(items.length, 1)) * 0.6);
  const svg = S("svg", { viewBox: `0 0 ${W} ${Ht}`, class: "ch-svg", role: "img", "aria-label": `${title}. ${summary}` }); const y = (v) => Tp + ih - Math.max(0, Math.min(1, v / max)) * ih;
  for (let i = 0; i <= 4; i++) { const v = (max * i) / 4; svg.append(S("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: i === 0 ? "ch-base" : "ch-grid" }), S("text", { x: L - 8, y: y(v) + 4, class: "ch-axis", "text-anchor": "end" }, txt(`${fmt(v)}${unit}`))); }
  items.forEach((it, i) => {
    const cx = L + ((i + 0.5) * iw) / items.length; const top = y(it.value ?? 0); const hgt = Tp + ih - top; const tip = `${it.label}: ${fmt(it.value)}${unit}`;
    // Rounded top, square bottom.
    const r = Math.min(6, bw / 2, hgt); const x0 = cx - bw / 2, x1 = cx + bw / 2, yb = Tp + ih;
    svg.append(S("path", { d: hgt > 0 ? `M${x0} ${yb} V${top + r} Q${x0} ${top} ${x0 + r} ${top} H${x1 - r} Q${x1} ${top} ${x1} ${top + r} V${yb} Z` : `M${x0} ${yb} H${x1}`, class: `ch-bar s${it.cls ?? color}`, "data-tip": tip }, T(tip)));
    svg.append(S("rect", { x: x0, y: top, width: bw, height: Math.max(0, hgt), class: `ch-bar s${it.cls ?? color}`, opacity: 0, "data-tip": tip }));
    svg.append(S("text", { x: cx, y: Ht - 8, class: "ch-axis", "text-anchor": "middle" }, txt(it.label.length > 8 ? `${it.label.slice(0, 7)}…` : it.label)));
    if (it.value) svg.append(S("text", { x: cx, y: top - 6, class: "ch-val", "text-anchor": "middle" }, txt(fmt(it.value))));
    if (has(it.marker)) { const mt = `${markerName}: ${fmt(it.marker)}${unit}`; svg.append(S("line", { x1: cx - bw / 2 - 4, x2: cx + bw / 2 + 4, y1: y(it.marker), y2: y(it.marker), class: "ch-marker", "data-tip": mt }, T(mt))); }
  });
  if (!items.length || items.every((i) => !i.value)) svg.append(S("text", { x: W / 2, y: Ht / 2, class: "ch-empty", "text-anchor": "middle" }, txt("No data yet")));
  return frame(title, svg, legend, tbl, { sub, wide });
}

/**
 * Subject-style comparison as plain HTML bars, so long names stay readable on any screen width.
 * items: [{ label, value, marker? }]. tone(value) can pick a colour class (0-6) per bar.
 */
export function meterChart({ title, items, max = 100, unit = "", valueName = "Score", markerName = "Class average", tone, sub, wide, summary = "" }) {
  const hasMarker = items.some((i) => has(i.marker));
  const body = H("div", "meter"); body.setAttribute("role", "img"); body.setAttribute("aria-label", `${title}. ${summary}`);
  items.forEach((it) => {
    const pct = Math.max(0, Math.min(100, ((it.value ?? 0) / max) * 100)); const fill = H("span", "meter-fill"); fill.style.width = `${pct}%`; const c = tone ? tone(it.value) : it.cls ?? 0; fill.style.background = `var(--c${c})`;
    const track = H("span", "meter-track", fill); track.dataset.tip = `${it.label}: ${fmt(it.value)}${unit}${has(it.marker) ? ` · ${markerName} ${fmt(it.marker)}${unit}` : ""}`;
    if (has(it.marker)) { const m = H("span", "meter-mark"); m.style.left = `calc(${Math.max(0, Math.min(100, (it.marker / max) * 100))}% - 1px)`; track.append(m); }
    const name = H("span", "", it.label); name.title = it.label;
    body.append(H("div", "meter-row", name, track, H("b", "", `${fmt(it.value)}${unit}`)));
  });
  if (!items.length) body.append(H("p", "muted", "No data yet"));
  const legend = hasMarker ? [{ name: valueName, cls: 0 }, { name: markerName, cls: "m" }] : [];
  return frame(title, body, legend, table(["", valueName, ...(hasMarker ? [markerName] : [])], items.map((i) => [i.label, i.value, ...(hasMarker ? [i.marker] : [])])), { sub, wide });
}

/** Ring chart for shares of a whole (for example grades given). items: [{ label, value, cls }]. */
export function donutChart({ title, items, center, centerSub = "", sub, wide }) {
  const total = items.reduce((p, i) => p + (i.value || 0), 0); const R = 60, C = 2 * Math.PI * R;
  const svg = S("svg", { viewBox: "0 0 160 160", class: "donut", role: "img", "aria-label": `${title}. ${items.map((i) => `${i.label} ${i.value}`).join(", ")}` });
  svg.append(S("circle", { cx: 80, cy: 80, r: R, fill: "none", stroke: "var(--surface-2)", "stroke-width": 18 }));
  let off = 0; const gap = items.filter((i) => i.value).length > 1 ? 2 : 0;
  items.forEach((it, i) => { if (!it.value) return; const len = (it.value / total) * C; const tip = `${it.label}: ${it.value} (${Math.round((it.value / total) * 100)}%)`; svg.append(S("circle", { cx: 80, cy: 80, r: R, class: `seg-arc s${it.cls ?? i}`, fill: "none", "stroke-dasharray": `${Math.max(0, len - gap)} ${C}`, "stroke-dashoffset": -off, transform: "rotate(-90 80 80)", "data-tip": tip }, T(tip))); off += len; });
  svg.append(S("text", { x: 80, y: 82, class: "donut-c", "text-anchor": "middle" }, txt(center ?? String(total))), S("text", { x: 80, y: 100, class: "donut-s", "text-anchor": "middle" }, txt(centerSub)));
  const key = H("div", "donut-key", items.flatMap((it, i) => [H("i", `ch-key s${it.cls ?? i}`), H("span", "", it.label), H("b", "", total ? `${it.value} · ${Math.round(((it.value || 0) / total) * 100)}%` : "0")]));
  return frame(title, H("div", "donut-wrap", svg, key), [], table(["", "Count"], items.map((i) => [i.label, i.value])), { sub, wide });
}

export const sparkline = (values, w = 96, h = 28) => {
  const v = values.filter(has); const svg = S("svg", { viewBox: `0 0 ${w} ${h}`, class: "spark", role: "img", "aria-label": `Trend: ${v.map(fmt).join(", ")}` }); if (v.length < 2) return svg;
  const lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1; const pts = values.map((x, i) => (!has(x) ? null : [(i * (w - 6)) / (values.length - 1) + 3, h - 4 - ((x - lo) / sp) * (h - 8)])).filter(Boolean);
  const up = v[v.length - 1] >= v[v.length - 2]; const cls = up ? "s2" : "s5";
  svg.append(S("polygon", { points: `${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")} ${pts[pts.length - 1][0].toFixed(1)},${h} ${pts[0][0].toFixed(1)},${h}`, class: `ch-area ${cls}` }));
  svg.append(S("path", { d: smooth(pts), class: `ch-line ${cls}` })); const last = pts[pts.length - 1]; svg.append(S("circle", { cx: last[0], cy: last[1], r: 2.5, class: `ch-dot ${cls}` })); return svg;
};
