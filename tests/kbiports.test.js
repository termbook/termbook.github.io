import { describe, it, expect } from "vitest";
import { passMarkOf, withPassMark, DEFAULT_GRADES } from "../src/lib/scores.js";
import { sameStructure } from "../src/lib/structure.js";

describe("pass mark", () => {
  it("reads the start of the lowest passing grade", () => { const m = passMarkOf(DEFAULT_GRADES); expect(m).toBe([...DEFAULT_GRADES].sort((a, b) => b.min - a.min).slice(-2)[0].min); });
  it("moving the pass mark keeps grades and pass mark in agreement", () => { expect(passMarkOf(withPassMark(DEFAULT_GRADES, 45))).toBe(45); });
});
describe("sameStructure", () => {
  it("ignores key order", () => { expect(sameStructure({ a: 1, b: { x: 1, y: 2 } }, { b: { y: 2, x: 1 }, a: 1 })).toBe(true); });
  it("sees real differences and treats missing as equal", () => { expect(sameStructure({ a: [1, 2] }, { a: [2, 1] })).toBe(false); expect(sameStructure(undefined, null)).toBe(true); });
});
