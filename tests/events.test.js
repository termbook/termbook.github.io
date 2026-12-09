import { describe, it, expect, vi } from "vitest";
vi.mock("../src/lib/firebase.js", () => ({ db: {}, auth: {} }));
vi.mock("firebase/firestore", () => ({ collection: vi.fn(), doc: vi.fn(), getDocs: vi.fn(), setDoc: vi.fn(), deleteDoc: vi.fn(), query: vi.fn(), limit: vi.fn(), serverTimestamp: vi.fn() }));
const E = await import("../src/lib/events.js");

describe("school calendar helpers", () => {
  it("lists only weekdays between two dates", () => { expect(E.weekdaysBetween("2026-10-29", "2026-11-02")).toEqual(["2026-10-29", "2026-10-30", "2026-11-02"]); });
  it("handles a single day and a weekend", () => { expect(E.weekdaysBetween("2026-10-28")).toEqual(["2026-10-28"]); expect(E.weekdaysBetween("2026-10-31", "2026-11-01")).toEqual([]); });
  it("sorts by date and marks done, on now and next", () => {
    const l = E.arrange([{ id: "c", start: "2026-12-20" }, { id: "a", start: "2026-09-01", end: "2026-09-02" }, { id: "b", start: "2026-10-05", end: "2026-10-09" }, { id: "d", start: "2027-01-04" }], "2026-10-07");
    expect(l.map((x) => [x.id, x.state])).toEqual([["a", "past"], ["b", "now"], ["c", "next"], ["d", "later"]]);
  });
  it("writes dates in words", () => { expect(E.rangeText("2026-10-28")).toBe("Wed 28 Oct 2026"); expect(E.rangeText("2026-10-29", "2026-10-30")).toBe("Thu 29 Oct to Fri 30 Oct 2026"); });
});

describe("ready-made Oyo calendar", () => {
  it("has fixed ids so loading it twice adds nothing new, and every break is a weekday range", () => {
    const ids = E.OYO_2026_2027.map((x) => x.id); expect(new Set(ids).size).toBe(ids.length);
    for (const b of E.OYO_2026_2027.filter((x) => x.kind === "break")) expect(E.weekdaysBetween(b.start, b.end).length).toBe(2);
  });
});
