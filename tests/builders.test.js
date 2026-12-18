// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { lineBuilder, chipPicker } from "../src/views/common.js";

const cols = [{ key: "min", label: "From", type: "number" }, { key: "g", label: "Grade" }, { key: "label", label: "Meaning" }];
const toRow = (l) => { const [min, g, label] = l.split("|").map((x) => x.trim()); return { min, g, label }; };
const fromRow = (r) => (r.min === "" && !r.g ? null : [r.min, r.g, r.label].join(" | ").replace(/( \| )+$/, ""));

describe("lineBuilder", () => {
  it("reads back exactly the lines it was given", () => {
    const text = "70 | A | Distinction\n60 | B\n0 | F";
    const el = lineBuilder({ label: "Grade", cols, toRow, fromRow, addLabel: "Add", initial: text });
    expect(el.value).toBe(text);
  });
  it("setting value rebuilds the rows and removing a row changes the output", () => {
    const el = lineBuilder({ label: "Grade", cols, toRow, fromRow, addLabel: "Add", initial: "" });
    el.value = "50 | C\n0 | F";
    expect(el.querySelectorAll(".lb-row").length).toBe(2);
    el.querySelector(".lb-row button").click();
    expect(el.value).toBe("0 | F");
  });
});

describe("chipPicker", () => {
  it("adds, de-duplicates and removes subjects", () => {
    const el = chipPicker({ label: "JSS subjects", initial: ["Mathematics"] });
    el.value = "Mathematics\nBiology\nmathematics";
    expect(el.value).toBe("Mathematics\nBiology\nmathematics");
    el.querySelector(".chip-e button").click();
    expect(el.value).toBe("Biology\nmathematics");
  });
});
