import { h, toast, formDialog, steps } from "../lib/dom.js";
import { state } from "../lib/store.js";
import { saveCell } from "../lib/data.js";
import { readStudentFile } from "../lib/students.js";
import { LBL } from "../lib/scores.js";
import { planScoreImport } from "../lib/scoreImport.js";
import { friendlyAuthError } from "./common.js";

/** Imports scores from an Excel or CSV file into the score sheet that is open, after showing a preview. */
export async function importScores({ file, roster, cls, arm, subject, classKey, session, term, weights, onDone }) {
  const plan = planScoreImport(await readStudentFile(file), roster, { cls, arm, weights });
  if (plan.error) { toast(plan.error, "error"); return; }
  const { todo, missing, bad, ambiguous, other } = plan;
  const list = (title, items) => (items.length ? h("div", {}, h("p", { class: "hint" }, title), h("ul", {}, items.slice(0, 15).map((x) => h("li", {}, x)), items.length > 15 ? h("li", {}, `…and ${items.length - 15} more`) : null)) : null);
  formDialog("Import scores", (close) => {
    const msg = h("p", { class: "hint", role: "status" });
    const go = h("button", { class: "btn btn-primary", type: "button", disabled: !todo.length, onclick: async () => {
      go.disabled = true; let done = 0;
      const meta = { teacher: state.profile?.name };
      const one = async ({ stu, vals }) => { for (const [k, v] of Object.entries(vals)) await saveCell(session, subject, classKey, meta, String(term), stu.id, k, v); done++; msg.textContent = `Saving ${done} of ${todo.length}…`; };
      try {
        await one(todo[0]); // the first write creates the sheet when it does not exist yet
        for (let i = 1; i < todo.length; i += 6) await Promise.all(todo.slice(i, i + 6).map(one));
        close("ok"); toast(`Scores imported for ${done} students`); onDone?.();
      } catch (e) { toast(friendlyAuthError(e), "error"); msg.textContent = `Stopped after ${done} students. Nothing is lost: you can run the import again.`; go.disabled = false; }
    } }, "Import and replace");
    return h("div", {}, steps(["Download template", "Upload file", "Preview", "Confirm"], 2),
      h("p", {}, todo.length ? `${todo.length} student${todo.length === 1 ? "" : "s"} will get scores for ${subject}, ${LBL[term]}. Scores already entered in the columns of the file are replaced; blank cells change nothing.` : "No students could be matched, so nothing will be imported."),
      other ? h("p", { class: "hint" }, `${other} row${other === 1 ? "" : "s"} for other classes or arms were skipped.`) : null,
      list("Names not found in this class (add the student first, or fix the spelling):", missing),
      list("Two students have this name, so it was skipped (make the names different first):", ambiguous),
      list("Scores not accepted:", bad), msg,
      h("div", { class: "dlg-actions" }, h("button", { class: "btn", type: "button", onclick: () => close("no") }, "Cancel"), go));
  });
}
