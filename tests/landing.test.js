// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "node:fs";

beforeAll(async () => {
  const html = readFileSync("public/index.html", "utf8");
  document.documentElement.innerHTML = html.replace(/<script[^>]*><\/script>/g, "").replace(/<script[\s\S]*?<\/script>/g, "");
  await import("../public/js/landing.js");
});

describe("landing page demo", () => {
  it("enables tabs and shows one panel at a time", () => {
    const tabs = [...document.querySelectorAll("#demo [role=tab]")];
    expect(document.getElementById("p-reg").hidden).toBe(false);
    expect(document.getElementById("p-sco").hidden).toBe(true);
    tabs[1].click();
    expect(tabs[1].getAttribute("aria-selected")).toBe("true");
    expect(document.getElementById("p-sco").hidden).toBe(false);
    expect(document.getElementById("p-reg").hidden).toBe(true);
  });
  it("register rings follow the toggles and Mark all AM works", () => {
    document.getElementById("mark-am").click();
    expect(document.getElementById("ring-am-t").textContent).toBe("AM 4 of 4");
    const pm = document.querySelector('input[data-s="pm"]:not(:checked)'); pm.checked = true; pm.dispatchEvent(new Event("change", { bubbles: true }));
    expect(document.getElementById("ring-pm-t").textContent).toBe("PM 3 of 4");
  });
  it("score total and grade update, and out-of-range marks are flagged not changed", () => {
    const sc = document.querySelector("[data-sc]"); const ins = sc.querySelectorAll("input");
    ins[3].value = "70"; ins[3].dispatchEvent(new Event("input"));
    expect(sc.querySelector("[data-total]").textContent).toBe("94"); expect(sc.querySelector("[data-grade]").textContent).toBe("A");
    ins[0].value = "11"; ins[0].dispatchEvent(new Event("input"));
    expect(ins[0].value).toBe("11"); expect(ins[0].getAttribute("aria-invalid")).toBe("true"); expect(sc.querySelector("[data-err]").hidden).toBe(false);
  });
  it("has no inline styles or scripts (strict CSP)", () => {
    const raw = readFileSync("public/index.html", "utf8");
    expect(/\sstyle=/.test(raw)).toBe(false); expect(/<style/i.test(raw)).toBe(false);
    expect(/<script(?![^>]*(src=|application\/ld\+json))/i.test(raw)).toBe(false);
  });
});
