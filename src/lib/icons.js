/** Line icons drawn on a 24px grid. icon(name) returns an inline SVG that inherits the text colour. */
const P = {
  home: "M3 10.5L12 3l9 7.5M5.5 9v11h5v-6h3v6h5V9",
  school: "M3 21h18M5 21V10l7-5 7 5v11M9.5 21v-5h5v5M12 10.5v.01",
  people: "M16 11a3 3 0 100-6 3 3 0 000 6zM8 12a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M15 14.6c3.2 0 7 1.2 7 5.4",
  teacher: "M12 11a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5M15.5 17.5l1.5 1.5 3-3",
  check: "M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM8 12.5l2.8 2.8L16.5 9",
  sheet: "M7 3h8l4 4v13a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM14.5 3v4.5H19M9.5 12.5h6M9.5 16.5h6",
  chart: "M4 20h16M7 16v-4M12 16V7M17 16v-7",
  report: "M6 3h12a1 1 0 011 1v16a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1zM9 8h6M9 12h6M9 16h3",
  gear: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z",
  log: "M8 6h12M8 12h12M8 18h8M4 6h.01M4 12h.01M4 18h.01",
  child: "M12 9a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM5 21c0-4.4 3.1-7.5 7-7.5s7 3.1 7 7.5",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  back: "M15 18l-6-6 6-6",
  logout: "M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l-5-5 5-5M5 12h11",
  up: "M7 14l5-5 5 5", down: "M7 10l5 5 5-5", flat: "M6 12h12",
  plus: "M12 5v14M5 12h14", upload: "M12 15V4M7.5 8.5L12 4l4.5 4.5M5 15v4a1 1 0 001 1h12a1 1 0 001-1v-4",
  download: "M12 4v11M7.5 10.5L12 15l4.5-4.5M5 15v4a1 1 0 001 1h12a1 1 0 001-1v-4",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
  alert: "M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z",
  trophy: "M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3",
  calendar: "M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1zM4 10h16M8 3v4M16 3v4",
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5",
  arrow: "M5 12h14M13 6l6 6-6 6",
  sun: "M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  moon: "M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z",
};
const NS = "http://www.w3.org/2000/svg";
export function icon(name, cls = "ic") {
  const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", cls);
  const p = document.createElementNS(NS, "path"); p.setAttribute("d", P[name] || P.grid); s.append(p); return s;
}
