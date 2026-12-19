import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createServer } from "vite";
import Excel from "exceljs";
import Zip from "jszip";

// Reuse the browser's two simulated camera frames. Only compare generated
// document structure to the reference. Verify image bytes against this run.
const out = process.argv[2];
const zip = (bytes) => Zip.loadAsync(bytes, { checkCRC32: true });
const source = await zip(readFileSync("/tmp/mqsio-report-fit.xlsx"));
const word = await zip(readFileSync("/tmp/mqsio-report-fit.docx"));
const images = await Promise.all(
  [1, 2].map(async (i) => {
    const bytes = await source
      .file("xl/media/image" + i + ".jpeg")
      .async("nodebuffer");
    assert(bytes.length > 500);
    assert.deepEqual(
      await word.file("word/media/image" + i + ".jpg").async("nodebuffer"),
      bytes,
    );
    return { bytes, width: i === 1 ? 1280 : 720, height: i === 1 ? 720 : 1280 };
  }),
);
const logo = readFileSync("public/plus/icon-192.png");
const input = {
  images,
  rows: ["قبل", "بعد"].map((detail, i) => ({
    photoNumber: i + 1,
    utmX: 42,
    utmY: 65,
    date: "2026-12-17",
    time: "12:01",
    fieldActivity: "Inspection",
    detail,
    stageNumber: "09",
  })),
  settings: { preparedBy: "Test", jobTitle: "QA" },
  scopeLabel: "day",
  ar: true,
  language: "ar",
  appendix: ["Video-17"],
  signatures: ["Approved by · Test"],
  branding: { consultant: { bytes: logo, width: 192, height: 192 } },
};
const server = await createServer({
  server: { middlewareMode: true },
  optimizeDeps: { noDiscovery: true },
});
try {
  const resolved = await server.environments.client.pluginContainer.resolveId(
    "exceljs",
    process.cwd() + "/src/inspection/generate.ts",
  );
  assert(
    resolved.id
      .split("?")[0]
      .endsWith("/node_modules/exceljs/dist/exceljs.min.js"),
  );
  const { generateInspectionDocument } = await server.ssrLoadModule(
    "/src/inspection/generate.ts",
  );
  const expected = JSON.parse(readFileSync("scripts/a03/office.json"));
  for (const format of ["xlsx", "docx"]) {
    const data = await generateInspectionDocument(format, input);
    const path = out + "/fixed." + format;
    writeFileSync(path, data);
    const doc = await zip(data);
    const hash = createHash("sha256");
    const media = [];
    for (const name of Object.keys(doc.files).sort()) {
      const entry = doc.files[name];
      if (entry.dir) continue;
      if (name.includes("/media/")) {
        media.push(await entry.async("nodebuffer"));
        continue;
      }
      let xml = await entry.async("string");
      if (name === "docProps/core.xml")
        xml = xml.replace(
          /(<dcterms:(?:created|modified)\b[^>]*>)[^<]+/g,
          "$1",
        );
      hash.update(JSON.stringify([name, xml]));
    }
    assert.equal(media.length, 3);
    for (const bytes of [logo, ...images.map((x) => x.bytes)])
      assert(media.some((x) => x.equals(bytes)));
    assert.equal(
      hash.digest("hex"),
      expected[format],
      format + " layout or content drift",
    );
    if (format === "xlsx") {
      const book = new Excel.Workbook();
      await book.xlsx.load(data);
      assert(book.worksheets[0].views[0].rightToLeft);
      assert.equal(book.worksheets[0].getImages().length, 3);
      let rows = 0;
      for await (const sheet of new Excel.stream.xlsx.WorkbookReader(path))
        for await (const row of sheet) rows++;
      assert.equal(rows, 9);
    }
    console.log(format, "CRC, markup, embedded photos and logo PASS");
  }
} finally {
  await server.close();
}
