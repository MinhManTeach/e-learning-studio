import { Document, Packer, Paragraph, TextRun } from "docx";
import { zipSync, strToU8 } from "fflate";
import type { Context, Student, Worksheet, Category } from "./model";
import { categoryLabels, worksheetSchema } from "./model";
const para = (text: string, bold = false) =>
  new Paragraph({
    spacing: { after: 160 },
    children: [new TextRun({ text, bold })],
  });
export async function worksheetWord(context: Context, worksheet: Worksheet) {
  const w = worksheetSchema.parse(worksheet);
  const children = [
    para("PHIẾU HỌC TẬP", true),
    para(w.title, true),
    para(`${context.subject} · Lớp ${context.grade} · ${context.topic}`),
    para(`Bộ sách: ${context.book}`),
    para("Họ và tên: __________________________ Lớp: ______ Ngày: __________"),
    para("Yêu cầu cần đạt", true),
    ...context.outcomes.map((o) => para(o)),
    ...w.tasks.flatMap((t, i) => [
      para(`Nhiệm vụ ${i + 1}`, true),
      ...t.instruction.split(/\r?\n/).map((s) => para(s)),
      para("________________________________________________________________"),
      para("________________________________________________________________"),
      para("________________________________________________________________"),
    ]),
    para("Tự đánh giá", true),
    para("☐ Em tự làm được   ☐ Em cần hỗ trợ   ☐ Em cần luyện tập thêm"),
    para(
      "Điều em muốn hỏi: __________________________________________________",
    ),
  ];
  children.push(
    new Paragraph({
      pageBreakBefore: true,
      children: [
        new TextRun({ text: "GỢI Ý ĐÁP ÁN — DÀNH CHO GIÁO VIÊN", bold: true }),
      ],
    }),
    ...w.tasks.flatMap((t, i) => [para(`Nhiệm vụ ${i + 1}: ${t.answer}`)]),
    para(
      "Ngữ liệu và bài tập được tạo mới. Giáo viên kiểm tra, sửa nội dung trước khi in; không phải bản sao SGK.",
    ),
  );
  return Packer.toBlob(
    new Document({
      styles: {
        default: {
          document: {
            run: { font: "Arial", size: 24 },
            paragraph: { spacing: { line: 300 } },
          },
        },
      },
      sections: [
        {
          properties: {
            page: {
              margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 },
            },
          },
          children,
        },
      ],
    }),
  );
}
const xml = (s: string) =>
  s
    .replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&apos;",
        })[c]!,
    )
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
/** Real OOXML XLSX; inline strings mean =,+,-,@ can never execute as formulas. */
export function feedbackExcel(
  context: Context,
  category: Category,
  students: Student[],
) {
  const rows = [
    [
      "Mã",
      "Họ và tên",
      "Lớp",
      "Môn / Nội dung",
      "Loại đánh giá",
      "Mức giáo viên chọn",
      "Minh chứng",
      "Nhận xét giáo viên duyệt",
    ],
    ...students.map((s) => [
      s.id,
      s.name,
      String(context.grade),
      context.subject,
      categoryLabels[category],
      s.level,
      s.evidence,
      s.comment,
    ]),
    [
      "Hướng dẫn",
      "Dữ liệu mẫu do giáo viên nhập; sửa nội dung trước khi chép sang phần mềm. Không phải định dạng nhập chung cho mọi học bạ số.",
    ],
    [
      "Căn cứ",
      "TT27/2020 Điều 6,7; TT22/2021 Điều 5,8,9; báo cáo TT89/2026 được cung cấp ngày 10/12/2026. Không ký số hay gửi học bạ.",
    ],
    ["Bài học", context.topic],
  ];
  const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const sheet = `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${[12, 26, 9, 25, 25, 24, 36, 70].map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.map((row, r) => `<row r="${r + 1}" ht="${r === 0 ? 32 : 60}" customHeight="1">${row.map((value, c) => `<c r="${String.fromCharCode(65 + c)}${r + 1}" s="${r === 0 ? 1 : 0}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`).join("")}</row>`).join("")}</sheetData><autoFilter ref="A1:H${students.length + 1}"/></worksheet>`;
  const files: Record<string, string> = {
    "[Content_Types].xml":
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    "_rels/.rels":
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    "xl/workbook.xml": `<workbook xmlns="${ns}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Nhan xet" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels":
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    "xl/styles.xml": `<styleSheet xmlns="${ns}"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/><color rgb="FFFFFFFF"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF185749"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs></styleSheet>`,
    "xl/worksheets/sheet1.xml": sheet,
  };
  return new Blob(
    [
      zipSync(
        Object.fromEntries(
          Object.entries(files).map(([k, v]) => [k, strToU8(v)]),
        ),
      ) as BlobPart,
    ],
    {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  );
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
