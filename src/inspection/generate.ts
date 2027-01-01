import {
  INSPECTION_COLUMNS,
  fitWithin,
  type InspectionRow,
  type InspectionSettings,
  type InspectionFormat,
} from "./data";
import type { InspectionImage } from "./images";
import { excelPhotoLayout, wordPhotoLayout } from "./layout";
import { reportTitle, tasks, type Task } from "../standard";
const arabicColumns = [
  "رقم الصورة",
  "UTM X",
  "UTM Y",
  "التاريخ",
  "الوقت",
  "النشاط الميداني",
  "الصورة",
  "رقم المرحلة",
];
function activity(r: InspectionDocument["rows"][number], ar?: boolean) {
  return ar && !r.customActivity && Object.hasOwn(tasks, r.fieldActivity)
    ? tasks[r.fieldActivity as keyof typeof tasks]
    : r.fieldActivity;
}
export type ReportLogo = InspectionImage;
export interface InspectionDocument {
  rows: Omit<InspectionRow, "photo">[];
  images: InspectionImage[];
  branding: {
    company?: ReportLogo;
    owner?: ReportLogo;
    consultant?: ReportLogo;
  };
  settings: InspectionSettings;
  scopeLabel: string;
  task?: Task;
  ar?: boolean;
}
// Every logo is provided by the user; never invent one.
function reportLogos({ branding, ar }: InspectionDocument) {
  return [
    { logo: branding.owner, label: ar ? "شعار المالك" : "Owner" },
    { logo: branding.consultant, label: ar ? "شعار الاستشاري" : "Consultant" },
    { logo: branding.company, label: ar ? "شعار الشركة" : "Company" },
  ].flatMap(({ logo, label }) =>
    logo &&
    logo.bytes.byteLength > 0 &&
    Number.isFinite(logo.width) &&
    logo.width > 0 &&
    Number.isFinite(logo.height) &&
    logo.height > 0
      ? [{ logo, label }]
      : [],
  );
}
const burgundy = "681B35";
const widths = [900, 1700, 1700, 1600, 1400, 1600, 5300, 1438];
// ExcelJS accepts native EMU anchors; col/row also satisfy its narrower public types.
function pixelAnchor(col: number, row: number, x: number, y: number) {
  return {
    col,
    row,
    nativeCol: col,
    nativeRow: row,
    nativeColOff: Math.round(x * 9525),
    nativeRowOff: Math.round(y * 9525),
  };
}
function base64(bytes: Uint8Array) {
  let result = "";
  for (let i = 0; i < bytes.length; i += 8192)
    result += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(result);
}
function legend(data: InspectionDocument) {
  const zones = [
    ...new Set(data.rows.flatMap((r) => (r.utmZone ? [r.utmZone] : []))),
  ];
  const missing = data.rows.filter(
    (r) => r.utmX === null || r.utmY === null,
  ).length;
  if (data.ar)
    return `${data.scopeLabel} · ${data.rows.length} صورة · WGS84 / UTM ${zones.join(", ") || "غير متاح"}${missing ? ` · ${missing} بلا إحداثيات (خانات فارغة)` : ""}`;
  return `${data.scopeLabel} · ${data.rows.length} photographs · WGS84 / UTM ${zones.join(", ") || "unavailable"}${missing ? ` · ${missing} photos without UTM (blank cells)` : ""}`;
}
function preparer(data: InspectionDocument) {
  if (data.ar)
    return `إعداد: ${data.settings.preparedBy || "—"}   |   المسمى الوظيفي: ${data.settings.jobTitle || "—"}`;
  return `Prepared By: ${data.settings.preparedBy || "—"}   |   Job Title: ${data.settings.jobTitle || "—"}`;
}
export async function generateInspectionXlsx(
  data: InspectionDocument,
): Promise<Uint8Array> {
  const ExcelJS = (await import("exceljs")).default;
  const book = new ExcelJS.Workbook();
  book.creator = data.settings.preparedBy || "MQSIO";
  book.subject = reportTitle(data.task, data.ar);
  const sheet = book.addWorksheet(
    data.ar
      ? "تقرير ميداني"
      : data.task && data.task.name !== "Inspection"
        ? "Field Report"
        : "Fence Inspection",
    {
      pageSetup: {
        paperSize: 9,
        orientation: "landscape",
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        printTitlesRow: "1:4",
        margins: {
          left: 0.25,
          right: 0.25,
          top: 0.35,
          bottom: 0.5,
          header: 0.15,
          footer: 0.2,
        },
      },
      views: [{ state: "frozen", ySplit: 4, rightToLeft: !!data.ar }],
    },
  );
  const photoLayout = excelPhotoLayout(data.images);
  const photoChars = photoLayout.columnWidth / 7; // 7 px per character in Calibri 11
  // Width that portrait photos do not need goes to the activity text beside them.
  sheet.columns = [8, 15, 15, 14, 12, 15 + 44 - photoChars, photoChars, 13].map(
    (width) => ({ width }),
  );
  const logos = reportLogos(data);
  const legacyHeader =
    logos.length === 2 &&
    data.task?.name !== "Other" &&
    logos[0].logo === data.branding.owner &&
    logos[1].logo === data.branding.company;
  const separateLogoRow = logos.length > 0 && !legacyHeader;
  sheet.mergeCells(separateLogoRow ? "A2:H2" : "A1:H2");
  sheet.getRow(1).height = separateLogoRow ? 48 : logos.length ? 34 : 17;
  sheet.getRow(2).height =
    data.task?.name === "Other" ? 52 : logos.length ? 34 : 17;
  const title = sheet.getCell(separateLogoRow ? "A2" : "A1");
  title.value = reportTitle(data.task, data.ar);
  title.font = {
    name: "Calibri",
    size: 19,
    bold: true,
    color: { argb: "FF" + burgundy },
  };
  title.alignment = {
    horizontal: "center",
    vertical: "middle",
    wrapText: true,
  };
  const placements = legacyHeader
    ? ([
        [logos[0].logo, pixelAnchor(0, 0, 48, 4), 76, 82],
        [logos[1].logo, pixelAnchor(6, 0, 203, 20), 190, 62],
      ] as const)
    : logos.map(
        ({ logo }, index) =>
          [logo, pixelAnchor([0, 3, 6][index], 0, 4, 4), 145, 56] as const,
      );
  for (const [logo, tl, maxWidth, maxHeight] of placements) {
    const size = fitWithin(logo.width, logo.height, maxWidth, maxHeight);
    const id = book.addImage({
      base64: `data:image/png;base64,${base64(logo.bytes)}`,
      extension: "png",
    });
    sheet.addImage(id, { tl, ext: size, editAs: "oneCell" });
  }
  sheet.mergeCells("A3:H3");
  const note = sheet.getCell("A3");
  note.value = legend(data);
  note.font = { name: "Calibri", size: 9, color: { argb: "FF66515A" } };
  note.alignment = { wrapText: true, vertical: "middle" };
  sheet.getRow(3).height = 30;
  const header = sheet.getRow(4);
  header.values = data.ar ? arabicColumns : [...INSPECTION_COLUMNS];
  header.height = 30;
  header.eachCell((cell) => {
    cell.font = {
      name: "Calibri",
      bold: true,
      size: 10,
      color: { argb: "FFFFFFFF" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF" + burgundy },
    };
    cell.alignment = {
      horizontal: "center",
      vertical: "middle",
      wrapText: true,
    };
  });
  let pageHeight = 0;
  data.rows.forEach((r, index) => {
    const row = sheet.addRow([
      r.photoNumber,
      r.utmX,
      r.utmY,
      r.date,
      r.time,
      activity(r, data.ar),
      "",
      r.stageNumber,
    ]);
    const image = data.images[index];
    const size = photoLayout.images[index];
    row.height = (photoLayout.cellHeights[index] * 72) / 96;
    if (pageHeight + row.height > 360.5 && index > 0) {
      sheet.getRow(row.number - 1).addPageBreak();
      pageHeight = 0;
    }
    pageHeight += row.height;
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = { name: "Calibri", size: 10 };
      cell.alignment = {
        horizontal: "center",
        vertical: "middle",
        wrapText: true,
      };
      cell.border = {
        top: { style: "thin", color: { argb: "FFD9CBD0" } },
        bottom: { style: "thin", color: { argb: "FFD9CBD0" } },
        left: { style: "thin", color: { argb: "FFD9CBD0" } },
        right: { style: "thin", color: { argb: "FFD9CBD0" } },
      };
      if (index % 2 === 1)
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF5EEE9" },
        };
    });
    row.getCell(2).numFmt = "0.000";
    row.getCell(3).numFmt = "0.000";
    const id = book.addImage({
      base64: `data:image/jpeg;base64,${base64(image.bytes)}`,
      extension: "jpeg",
    });
    sheet.addImage(id, {
      tl: pixelAnchor(
        6,
        row.number - 1,
        (photoLayout.columnWidth - size.width) / 2,
        0,
      ),
      // Tied to the cell's far corner, a full photo stays full in every spreadsheet viewer.
      ...(size.width === photoLayout.columnWidth
        ? { br: pixelAnchor(7, row.number, 0, 0) }
        : { ext: size }),
      editAs: "oneCell",
    } as Parameters<typeof sheet.addImage>[1]);
  });
  const end = data.rows.length + 6;
  sheet.mergeCells(`A${end}:H${end}`);
  const final = sheet.getCell(`A${end}`);
  final.value = preparer(data);
  final.font = {
    name: "Calibri",
    bold: true,
    size: 11,
    color: { argb: "FF" + burgundy },
  };
  final.alignment = { vertical: "middle", wrapText: true };
  sheet.getRow(end).height = 40;
  sheet.pageSetup.printArea = `A1:H${end}`;
  sheet.headerFooter.oddFooter = `&L${preparer(data)
    .replaceAll("&", "&&")
    .replace(/[\r\n]/g, " ")
    .slice(0, 200)}${data.ar ? "&Rصفحة &P من &N" : "&RPage &P of &N"}`;
  return new Uint8Array(await book.xlsx.writeBuffer());
}
export async function generateInspectionDocx(
  data: InspectionDocument,
): Promise<Uint8Array> {
  const D = await import("docx");
  const text = (value: string, bold = false) =>
    new D.Paragraph({
      bidirectional: data.ar,
      alignment: D.AlignmentType.CENTER,
      spacing: { before: 40, after: 40 },
      children: [
        new D.TextRun({
          text: value,
          bold,
          size: 18,
          color: bold ? "FFFFFF" : "351B25",
        }),
      ],
    });
  const photoLayout = wordPhotoLayout(data.images);
  // The photo column is as wide as its photos; the activity text takes what they do not need.
  const photoWidth = photoLayout.cellWidth * 15 + 20;
  const columns = widths.map((width, col) =>
    col === 6 ? photoWidth : col === 5 ? width + widths[6] - photoWidth : width,
  );
  const picture = (
    image: InspectionImage,
    maxWidth: number,
    maxHeight: number,
    description: string,
  ) =>
    new D.ImageRun({
      type: "png",
      data: image.bytes,
      transformation: fitWithin(image.width, image.height, maxWidth, maxHeight),
      altText: { title: description, description, name: description },
    });
  const photograph = (index: number, photoNumber: number) => {
    const description = data.ar
      ? `صورة مختومة ${photoNumber}`
      : `Stamped photograph ${photoNumber}`;
    return new D.ImageRun({
      type: "jpg",
      data: data.images[index].bytes,
      transformation: photoLayout.images[index],
      altText: { title: description, description, name: description },
    });
  };
  const noBorder = { style: D.BorderStyle.NONE, size: 0, color: "FFFFFF" };
  const noBorders = {
    top: noBorder,
    bottom: noBorder,
    left: noBorder,
    right: noBorder,
    insideHorizontal: noBorder,
    insideVertical: noBorder,
  };
  const logos = reportLogos(data);
  const legacyHeader =
    logos.length === 2 &&
    data.task?.name !== "Other" &&
    logos[0].logo === data.branding.owner &&
    logos[1].logo === data.branding.company;
  const legacyBrandHeader = () =>
    new D.Table({
      width: { size: 15638, type: D.WidthType.DXA },
      columnWidths: [3000, 9638, 3000],
      borders: noBorders,
      layout: D.TableLayoutType.FIXED,
      rows: [
        new D.TableRow({
          children: [
            new D.TableCell({
              width: { size: 3000, type: D.WidthType.DXA },
              children: [
                new D.Paragraph({
                  bidirectional: data.ar,
                  alignment: D.AlignmentType.LEFT,
                  children: [picture(logos[0].logo, 70, 76, logos[0].label)],
                }),
              ],
            }),
            new D.TableCell({
              width: { size: 9638, type: D.WidthType.DXA },
              verticalAlign: D.VerticalAlign.CENTER,
              children: [
                new D.Paragraph({
                  bidirectional: data.ar,
                  alignment: D.AlignmentType.CENTER,
                  children: [
                    new D.TextRun({
                      text: reportTitle(data.task, data.ar),
                      bold: true,
                      size: 30,
                      color: burgundy,
                    }),
                  ],
                }),
              ],
            }),
            new D.TableCell({
              width: { size: 3000, type: D.WidthType.DXA },
              verticalAlign: D.VerticalAlign.CENTER,
              children: [
                new D.Paragraph({
                  bidirectional: data.ar,
                  alignment: D.AlignmentType.RIGHT,
                  children: [picture(logos[1].logo, 174, 70, logos[1].label)],
                }),
              ],
            }),
          ],
        }),
      ],
    });
  const titleParagraph = new D.Paragraph({
    bidirectional: data.ar,
    alignment: D.AlignmentType.CENTER,
    children: [
      new D.TextRun({
        text: reportTitle(data.task, data.ar),
        bold: true,
        size: 30,
        color: burgundy,
      }),
    ],
  });
  const brandHeader = legacyHeader
    ? [legacyBrandHeader()]
    : logos.length
      ? [
          new D.Paragraph({
            bidirectional: data.ar,
            alignment: D.AlignmentType.CENTER,
            children: logos.flatMap(({ logo, label }, index) => [
              ...(index ? [new D.TextRun("    ")] : []),
              picture(logo, 145, 54, label),
            ]),
          }),
          titleParagraph,
        ]
      : [titleParagraph];
  const header = new D.TableRow({
    tableHeader: true,
    cantSplit: true,
    children: (data.ar ? arabicColumns : INSPECTION_COLUMNS).map(
      (label, index) =>
        new D.TableCell({
          width: { size: columns[index], type: D.WidthType.DXA },
          shading: { fill: burgundy },
          verticalAlign: D.VerticalAlign.CENTER,
          children: [text(label, true)],
        }),
    ),
  });
  const rows = data.rows.map(
    (r, index) =>
      new D.TableRow({
        cantSplit: true,
        children: [
          String(r.photoNumber),
          r.utmX === null ? "" : r.utmX.toFixed(3),
          r.utmY === null ? "" : r.utmY.toFixed(3),
          r.date,
          r.time,
          activity(r, data.ar),
          "",
          r.stageNumber,
        ].map(
          (value, col) =>
            new D.TableCell({
              width: { size: columns[col], type: D.WidthType.DXA },
              verticalAlign: D.VerticalAlign.CENTER,
              ...(col === 6 && {
                margins: { top: 0, bottom: 0, left: 0, right: 0 },
              }),
              shading: { fill: index % 2 === 1 ? "F5EEE9" : "FFFFFF" },
              children:
                col === 6
                  ? [
                      new D.Paragraph({
                        bidirectional: data.ar,
                        alignment: D.AlignmentType.CENTER,
                        spacing: { before: 0, after: 0 },
                        // A tiny paragraph mark leaves no line of space under the photo.
                        run: { size: 2 },
                        children: [photograph(index, r.photoNumber)],
                      }),
                    ]
                  : [text(value)],
            }),
        ),
      }),
  );
  const doc = new D.Document({
    creator: data.settings.preparedBy || "MQSIO",
    title: reportTitle(data.task, data.ar),
    styles: {
      default: {
        document: {
          run: { font: "Calibri", size: 18 },
          paragraph: { spacing: { after: 80 } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906,
              height: 16838,
              orientation: D.PageOrientation.LANDSCAPE,
            },
            margin: {
              top: logos.length ? 1800 : 1100,
              bottom: 1000,
              left: 600,
              right: 600,
              header: 300,
              footer: 400,
            },
          },
        },
        headers: { default: new D.Header({ children: brandHeader }) },
        footers: {
          default: new D.Footer({
            children: [
              new D.Paragraph({
                bidirectional: data.ar,
                alignment: D.AlignmentType.CENTER,
                children: [
                  new D.TextRun({
                    text: preparer(data),
                    size: 18,
                    color: burgundy,
                  }),
                ],
              }),
              new D.Paragraph({
                bidirectional: data.ar,
                alignment: D.AlignmentType.CENTER,
                children: [
                  new D.TextRun(data.ar ? "صفحة " : "Page "),
                  new D.TextRun({ children: [D.PageNumber.CURRENT] }),
                  new D.TextRun(data.ar ? " من " : " of "),
                  new D.TextRun({ children: [D.PageNumber.TOTAL_PAGES] }),
                ],
              }),
            ],
          }),
        },
        children: [
          new D.Paragraph({
            bidirectional: data.ar,
            text: legend(data),
            spacing: { after: 140 },
          }),
          new D.Table({
            width: { size: 15638, type: D.WidthType.DXA },
            columnWidths: columns,
            layout: D.TableLayoutType.FIXED,
            // Word applies the largest top and bottom margin to the whole row, so any
            // value here would leave a strip above and below each photo.
            margins: { top: 0, bottom: 0, left: 80, right: 80 },
            visuallyRightToLeft: data.ar,
            rows: [header, ...rows],
          }),
          new D.Paragraph({
            bidirectional: data.ar,
            spacing: { before: 200 },
            children: [
              new D.TextRun({
                text: preparer(data),
                bold: true,
                color: burgundy,
              }),
            ],
          }),
        ],
      },
    ],
  });
  return new Uint8Array(await D.Packer.toArrayBuffer(doc));
}
export async function generateInspectionDocument(
  format: InspectionFormat,
  data: InspectionDocument,
) {
  if (!data.rows.length || data.rows.length !== data.images.length)
    throw new Error(
      "The report must contain one embedded image for every photograph.",
    );
  return format === "xlsx"
    ? generateInspectionXlsx(data)
    : generateInspectionDocx(data);
}
