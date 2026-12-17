import { expect, it } from "vitest";
import { languages } from "./report";
import { taskKeys, taskLabel, roleLabel, safeReportLanguage } from "./reportLabels";
it.each(languages)("provides report task and signatory labels in %s", language => {
  for (const key of taskKeys) expect(taskLabel(language, key).trim()).not.toBe("");
  for (const role of ["prepared","reviewed","engineer","consultant","manager","approved"] as const)
    expect(roleLabel(language, role).trim()).not.toBe("");
  expect(taskLabel(language,"other","  Z5 / خاص  ")).toBe("  Z5 / خاص  ");
});
it("uses approved stable keys, Arabic labels and English fallback", () => {
  expect(taskLabel("ar","survey")).toBe("رفع مساحي");
  expect(roleLabel("en","prepared")).toBe("Prepared By");
  expect(safeReportLanguage("xx")).toBe("en");
  expect(safeReportLanguage("zh-Hans")).toBe("zh-Hans");
});
