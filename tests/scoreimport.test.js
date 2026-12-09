import { describe, it, expect } from "vitest";
import { planScoreImport } from "../src/lib/scoreImport.js";

const roster = [{ id: "1", name: "ADEWUMI STEPHEN" }, { id: "2", name: "OJO ABDULLAHI ADEMOLA" }, { id: "3", name: "TWIN ONE" }, { id: "4", name: "Twin One" }, { id: "5", name: "KABIRU SUMAYAT" }];
const w = { a: 10, b: 10, c: 10, e: 70 };
const head = ["Name", "Class", "Arm", "1st Test", "2nd Test", "3rd Test", "Exam"];

describe("planScoreImport", () => {
  it("matches names, keeps zeros, leaves blanks alone", () => {
    const p = planScoreImport([head, ["ADEWUMI STEPHEN", "JSS3", "A", 10, 5, 0, 42], ["KABIRU SUMAYAT", "JSS3", "A", 1, 5, 0, ""]], roster, { cls: "JSS3", arm: "A", weights: w });
    expect(p.todo[0].vals).toEqual({ a: 10, b: 5, c: 0, e: 42 });
    expect(p.todo[1].vals).toEqual({ a: 1, b: 5, c: 0 });
  });
  it("skips other classes and arms so one file can hold many classes", () => {
    const p = planScoreImport([head, ["ADEWUMI STEPHEN", "JSS3", "B", 1, 1, 1, 1], ["ADEWUMI STEPHEN", "JSS2", "A", 1, 1, 1, 1]], roster, { cls: "JSS3", arm: "A", weights: w });
    expect(p.todo).toHaveLength(0); expect(p.other).toBe(2);
  });
  it("matches names in any word order", () => {
    const p = planScoreImport([head, ["Ademola Ojo Abdullahi", "", "", 5, "", "", ""]], roster, { cls: "JSS3", arm: "A", weights: w });
    expect(p.todo[0].stu.id).toBe("2");
  });
  it("rejects scores above the weight, text, and negatives; blanks are not errors", () => {
    const p = planScoreImport([head, ["ADEWUMI STEPHEN", "", "", 11, "x", -1, 71]], roster, { cls: "JSS3", arm: "A", weights: w });
    expect(p.bad).toHaveLength(4); expect(p.todo).toHaveLength(0);
  });
  it("reports unknown and duplicate-named students instead of guessing", () => {
    const p = planScoreImport([head, ["NOBODY HERE", "", "", 1, "", "", ""], ["Twin One", "", "", 1, "", "", ""]], roster, { cls: "JSS3", arm: "A", weights: w });
    expect(p.missing).toEqual(["NOBODY HERE"]); expect(p.ambiguous).toEqual(["Twin One"]);
  });
  it("ignores a student listed twice", () => {
    const p = planScoreImport([head, ["ADEWUMI STEPHEN", "", "", 10, "", "", ""], ["ADEWUMI STEPHEN", "", "", 5, "", "", 9]], roster, { cls: "JSS3", arm: "A", weights: w });
    expect(p.todo).toHaveLength(1); expect(p.todo[0].vals.a).toBe(10); expect(p.bad).toHaveLength(1);
  });
  it("needs a Name column and a score column", () => {
    expect(planScoreImport([["Foo"]], roster, { cls: "J", arm: "A", weights: w }).error).toMatch(/Name/);
    expect(planScoreImport([["Name", "Foo"]], roster, { cls: "J", arm: "A", weights: w }).error).toMatch(/score columns/);
  });
});

describe("3rd CA heading", () => {
  it("reads a 3rd CA column as the third test", () => {
    const p = planScoreImport([["Name", "1st CA", "2nd CA", "3rd CA", "Exam"], ["ADEWUMI STEPHEN", 9, 8, 7, 60]], roster, { cls: "JSS3", arm: "A", weights: w });
    expect(p.todo[0].vals).toEqual({ a: 9, b: 8, c: 7, e: 60 });
  });
});
