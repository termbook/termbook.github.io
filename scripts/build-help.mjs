// Turns the three role guides in docs/ into static pages under public/help/. No dependencies; handles the small Markdown subset the guides use.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const GUIDES = [["admin", "ADMIN_GUIDE.md", "School admin guide"], ["teacher", "TEACHER_GUIDE.md", "Teacher guide"], ["parent", "PARENT_GUIDE.md", "Parent and student guide"]];
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (t) => esc(t).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>").replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, u) => (/^(https?:\/\/|\/|#)/.test(u) ? `<a href="${u}">${a}</a>` : a));
function render(md) {
  const out = []; const stack = []; let para = [];
  const flush = () => { if (para.length) { out.push(`<p>${inline(para.join(" "))}</p>`); para = []; } };
  const closeTo = (n) => { while (stack.length > n) out.push(`</li></${stack.pop().tag}>`); };
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, ""); let m;
    if (!line.trim()) { flush(); continue; }
    if ((m = line.match(/^(#{1,3})\s+(.*)/))) { flush(); closeTo(0); const l = m[1].length + (m[1].length === 1 ? 0 : 0); out.push(`<h${l}>${inline(m[2])}</h${l}>`); continue; }
    if ((m = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)/))) {
      flush(); const depth = Math.floor(m[1].length / 2); const tag = /\d/.test(m[2]) ? "ol" : "ul";
      if (depth < stack.length) { closeTo(depth + 1); out.push("</li>"); } else if (depth === stack.length) { if (stack.length) out.push("</li>"); }
      if (depth >= stack.length) { stack.push({ tag }); out.push(`<${tag}>`); }
      out.push(`<li>${inline(m[3])}`); continue;
    }
    if (stack.length && /^\s+/.test(line)) { out.push(" " + inline(line.trim())); continue; }
    closeTo(0); para.push(line.trim());
  }
  flush(); closeTo(0); return out.join("\n");
}
const page = (title, body, nav, slug = "") => `<!doctype html>
<html lang="en-NG"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'self'; form-action 'self'">
<meta name="theme-color" content="#3B3FD1"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/tokens.css"><link rel="stylesheet" href="/css/base.css"><link rel="stylesheet" href="/css/landing.css">
<title>${esc(title)} | Termbook help</title><meta name="description" content="Step-by-step help for Termbook: ${esc(title)}."><link rel="canonical" href="https://termbook.github.io/help/${slug}">
</head><body><a class="skip" href="#main">Skip to content</a>
<header class="site-header scrolled help-head"><div class="wrap"><a class="brand" href="/"><img src="/assets/icons/logo.svg" width="36" height="36" alt="">Termbook</a><nav class="help-nav" aria-label="Help">${nav}</nav></div></header>
<main class="wrap legal help" id="main">${body}<p><a href="/help/">All guides</a> · <a href="/">Back to Termbook</a></p></main></body></html>
`;
mkdirSync("public/help", { recursive: true });
const nav = GUIDES.map(([id, , t]) => `<a class="link" href="/help/${id}.html">${esc(t.replace(" guide", ""))}</a>`).join("");
for (const [id, file, title] of GUIDES) writeFileSync(`public/help/${id}.html`, page(title, render(readFileSync(`docs/${file}`, "utf8")), nav, `${id}.html`));
writeFileSync("public/help/index.html", page("Help", `<h1>Help</h1><p>Step-by-step guides for each role.</p><ul>${GUIDES.map(([id, , t]) => `<li><a href="/help/${id}.html">${esc(t)}</a></li>`).join("")}</ul>`, nav));
console.log("Wrote public/help/*.html");
