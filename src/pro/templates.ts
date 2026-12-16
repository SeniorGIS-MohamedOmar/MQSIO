import {
  assertValidSchema,
  type Column,
  type ExtractionSchema,
} from "./extractionSchema";
const field = (
  id: string,
  label: string,
  type: Column["type"] = "text",
  required = false,
  unit?: string,
): Column => ({ id, label, type, required, ...(unit ? { unit } : {}) });
const location = field("location", "Recorded location", "coordinates");
const notes = field("notes", "Observations");
const asset = field("asset", "Asset identifier", "text", true);
const date = field("date", "Observation date", "date");
const library: ExtractionSchema[] = [
  {
    id: "inventory",
    name: "Equipment Inventory",
    rowMeaning: "One equipment unit",
    columns: [asset, field("model", "Model"), location],
  },
  {
    id: "nameplate",
    name: "Equipment Nameplate Extraction",
    rowMeaning: "One nameplate",
    columns: [
      field("serial", "Serial number"),
      field("voltage", "Rated voltage", "number", false, "V"),
      field("power", "Rated power", "number", false, "kW"),
    ],
  },
  {
    id: "inspection",
    name: "Site Inspection",
    rowMeaning: "One site observation",
    columns: [date, location, notes],
  },
  {
    id: "infrastructure",
    name: "Infrastructure Documentation",
    rowMeaning: "One infrastructure asset",
    columns: [asset, location, notes],
  },
  {
    id: "construction",
    name: "Construction Monitoring",
    rowMeaning: "One construction element",
    columns: [
      date,
      field("element", "Element"),
      field("stage", "Visible stage"),
      notes,
    ],
  },
  {
    id: "defect",
    name: "Defect Documentation",
    rowMeaning: "One observed defect",
    columns: [
      location,
      field("observation", "Visible defect", "text", true),
      field("image", "Supporting image", "imageReference"),
    ],
  },
  {
    id: "vegetation",
    name: "Vegetation Survey",
    rowMeaning: "One plant",
    columns: [
      location,
      field("species", "Species"),
      field("height", "Measured height", "number", false, "m"),
      notes,
    ],
  },
  {
    id: "custom",
    name: "General Custom Data Extraction",
    rowMeaning: "One observation",
    columns: [notes],
  },
];
// Independent copies allow editing and ordering without changing library defaults.
export const templates = () => structuredClone(library);
export function templateFile(schema: ExtractionSchema) {
  assertValidSchema(schema);
  return JSON.stringify({ version: 1, schema });
}
export function readTemplate(text: string): ExtractionSchema {
  const value = JSON.parse(text);
  if (value?.version !== 1 || !value.schema)
    throw Error("Unknown template format");
  assertValidSchema(value.schema);
  return value.schema;
}
