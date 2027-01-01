import { expect, it } from "vitest";
import JSZip from "jszip";
import { generateInspectionDocument, type InspectionDocument } from "./generate";

// Synthetic image bytes test OOXML embedding and header structure, not visual fidelity.
const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2QAAAAASUVORK5CYII="), c => c.charCodeAt(0));
const logo = () => ({ bytes: png.slice(), width: 1, height: 1 });
it.each(Array.from({length:8}, (_,i)=>i))("generates both report formats with logo mask %i", async mask => {
  const branding: InspectionDocument["branding"] = {
    ...(mask & 1 ? { company: logo() } : {}),
    ...(mask & 2 ? { consultant: logo() } : {}),
    ...(mask & 4 ? { owner: logo() } : {}),
  };
  const count = Object.keys(branding).length;
  const data: InspectionDocument = {
    branding, settings:{preparedBy:"Tester",jobTitle:"Engineer"}, scopeLabel:"Synthetic",
    rows:[{photoNumber:1,utmX:null,utmY:null,utmZone:null,date:"2026-12-16",time:"08:00:00",fieldActivity:"Inspection",stageNumber:"1",recordId:"test"}],
    images:[{bytes:Uint8Array.of(255,216,255,217),width:1,height:1}],
  };
  const doc = await JSZip.loadAsync(await generateInspectionDocument("docx", data));
  const header = await doc.file("word/header1.xml")!.async("string");
  expect(header).toContain("Periodic Fence Inspection");
  expect((header.match(/<w:drawing>/g) ?? []).length).toBe(count);
  if (!count) expect(header).not.toContain("<w:tbl>");
  const xlsx = await JSZip.loadAsync(await generateInspectionDocument("xlsx", data));
  const drawing = await xlsx.file("xl/drawings/drawing1.xml")!.async("string");
  expect((drawing.match(/<xdr:pic>/g) ?? []).length).toBe(count + 1);
}, 20000);
