import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ComparisonReport, type ComparisonInput } from "./ComparisonReport";
import { languages, observationLabels } from "./report";
import { taskLabel, roleLabel } from "./reportLabels";
import { transcript } from "./voice";
const a = {
  id: "first",
  sessionId: "a",
  project: "<Site>",
  asset: "X-07",
  stage: "1",
  day: "2026-01-01",
  createdAt: "2026-01-01T00:00:00Z",
  kind: "photo" as const,
  blob: new Blob(["a"]),
  location: { latitude: 2, longitude: 3, accuracy: 4 },
  mime: "image/jpeg",
};
const b = {
  ...a,
  id: "second",
  createdAt: "2026-02-01T00:00:00Z",
  kind: "video" as const,
  mime: "video/mp4",
  location: null,
};
const input: ComparisonInput = {
  items: [b, a],
  pairs: [{ id: "p", before: a.id, after: b.id }],
  language: "en",
  preference: { mode: "app" },
  task: "survey",
  signatories: [
    { role: "engineer", name: "سعيد", selected: true, signatureArea: true },
  ],
  images: new Map([[a.id, "blob:local"]]),
};
function render(props: Partial<ComparisonInput> = {}) {
  return renderToStaticMarkup(
    createElement(ComparisonReport, { ...input, ...props }),
  );
}
it.each(languages)("prints localized comparison in %s", (language) => {
  const html = render({ preference: { mode: "fixed", language } });
  expect(html).toContain(
    'dir="' + (["ar", "ur"].includes(language) ? "rtl" : "ltr") + '"',
  );
  expect(html).toContain(taskLabel(language, "survey"));
  expect(html).toContain(roleLabel(language, "engineer"));
  expect(html).toContain(observationLabels(language).after);
  expect(html).toContain("&lt;Site&gt;");
  expect(html).toContain("2, 3 ± 4 m");
  expect(html).toContain("WGS84 —");
  expect(html.indexOf(a.createdAt)).toBeLessThan(html.indexOf(b.createdAt));
});
it("retains pending and custom text and omits empty signatories", () => {
  const html = render({
    items: [a],
    pairs: [{ id: "p", before: a.id }],
    task: "other",
    custom: "  A&B  ",
    signatories: [],
  });
  expect(html).toContain("Pending After");
  expect(html).toContain("  A&amp;B  ");
  expect(html).not.toContain("Responsible Engineer");
});
it("rejects omitted photos, external loads and unconfirmed notes", () => {
  expect(() => render({ images: new Map() })).toThrow("Missing");
  expect(() =>
    render({ images: new Map([[a.id, "https://example.com/a"]]) }),
  ).toThrow("Local");
  expect(() =>
    render({ transcripts: new Map([[a.id, transcript(a, "ar", "نص")]]) }),
  ).toThrow("Unapproved");
});
