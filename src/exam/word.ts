import { isReadingSubject, primaryVietnameseNote } from "./primary";
import { formatPoints, formatPointText } from "./format";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  ShadingType,
} from "docx";
import {
  matrixRows,
  kindNames,
  levelNames,
  matrixErrors,
  validateAnswer,
  type ExamDraft,
} from "./model";
export const partNames = {
  matrix: "Ma trận",
  specification: "Bản đặc tả",
  exam: "Đề kiểm tra",
  answers: "Đáp án và hướng dẫn chấm",
};
export type WordPart = keyof typeof partNames;
const line = (s: string, bold = false) =>
  new Paragraph({
    spacing: { after: 100 },
    children: [new TextRun({ text: formatPointText(s), bold })],
  });
const lines = (s: string) => s.split(/\r?\n/).map((t) => line(t));
function table(rows: string[][], widths: number[]) {
  return new Table({
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: widths,
    rows: rows.map(
      (row, i) =>
        new TableRow({
          tableHeader: i === 0,
          children: row.map(
            (v, j) =>
              new TableCell({
                width: { size: widths[j], type: WidthType.DXA },
                shading:
                  i === 0
                    ? { type: ShadingType.CLEAR, fill: "E8F1FA" }
                    : undefined,
                children: v.split("\n").map((t) => line(t, i === 0)),
              }),
          ),
        }),
    ),
  });
}
export async function examWord(
  draft: ExamDraft,
  part: WordPart,
): Promise<Uint8Array> {
  const m = draft.matrix;
  const english = m.grade <= 5 && m.subject === "Ngoại ngữ 1";
  if (matrixErrors(m).length) throw new Error("Ma trận chưa hợp lệ.");
  if (part !== "matrix" && (!draft.reviewed || !draft.answer))
    throw new Error("Cần rà soát đề trước khi xuất.");
  const a = draft.answer ? validateAnswer(m, draft.answer) : undefined;
  const children: (Paragraph | Table)[] = [
    line(m.department || "PHÒNG GIÁO DỤC VÀ ĐÀO TẠO …", true),
    line(m.school || "TRƯỜNG …", true),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240, after: 160 },
      children: [
        new TextRun({
          text: (english && part === "exam"
            ? "ENGLISH TEST"
            : partNames[part]
          ).toLocaleUpperCase("vi"),
          bold: true,
          size: 30,
        }),
      ],
    }),
    line(
      english
        ? `English · Grade ${m.grade}`
        : `${m.term} · Môn ${m.subject} · Lớp ${m.grade}`,
      true,
    ),
    line(
      english
        ? `Time: ${m.minutes} minutes · Total: 10 points`
        : `Thời gian làm bài: ${m.minutes} phút · Thang điểm: 10`,
    ),
  ];
  if (m.subject === "Tiếng Việt") children.push(line(primaryVietnameseNote));
  if (english && part === "exam")
    children.push(
      line(
        "Your teacher will read the listening script. Speaking is assessed separately.",
      ),
    );
  if (part === "matrix") {
    children.push(
      line(
        "Các tỉ lệ và dạng câu là cấu hình của giáo viên; mẫu THCS tham khảo CV 7991, không áp đặt như quy định bắt buộc.",
      ),
    );
    children.push(
      table(
        [
          [
            "Chủ đề / Nội dung",
            "Biết / Mức 1",
            "Hiểu / Mức 2",
            "Vận dụng / Mức 3",
            "Tổng",
          ],
          ...matrixRows(m),
        ],
        [1700, 2000, 2000, 2000, 1100],
      ),
    );
  } else if (a) {
    if (part === "specification")
      children.push(
        table(
          [
            ["Câu", "Chủ đề / Mức độ", "Yêu cầu cần đạt", "Dạng / Điểm"],
            ...a.questions.map((q) => [
              String(q.id),
              `${m.cells.find((c) => c.id === q.cellId)?.topic}\n${levelNames[q.level]}`,
              q.requirement,
              `${kindNames[q.kind]}\n${formatPoints(q.points)} điểm`,
            ]),
          ],
          [600, 2400, 4200, 1600],
        ),
      );
    if (part === "exam") {
      children.push(
        line(
          english
            ? "Name: ............................................... Class: ............"
            : "Họ và tên: ............................................... Lớp: ............",
        ),
        table(
          [
            english ? ["Score", "Teacher comments"] : ["Điểm", "Lời nhận xét"],
            ["", ""],
          ],
          [1800, 7000],
        ),
      );
      if (isReadingSubject(m.subject)) children.push(line("I. ĐỌC HIỂU", true));
      if (a.reading)
        children.push(
          line(english ? "READING PASSAGE" : "NGỮ LIỆU ĐỌC HIỂU", true),
          ...lines(a.reading),
          line(a.readingSource),
        );
      let writingStarted = false;
      for (const q of a.questions) {
        if (
          isReadingSubject(m.subject) &&
          !writingStarted &&
          m.cells.find((c) => c.id === q.cellId)?.topic === "Viết"
        ) {
          children.push(line("II. VIẾT", true));
          writingStarted = true;
        }
        children.push(
          new Paragraph({
            spacing: { after: 100 },
            children: [
              new TextRun({
                text: english
                  ? `Question ${q.id}. (${formatPoints(q.points)} points) `
                  : `Câu ${q.id}. (${formatPoints(q.points)} điểm) `,
                bold: true,
              }),
              new TextRun({
                text: formatPointText(
                  (m.subject === "Tin học và Công nghệ"
                    ? `[${m.cells.find((c) => c.id === q.cellId)?.topic.startsWith("Tin học") ? "Tin học" : "Công nghệ"}] `
                    : "") + q.prompt.replace(/^\[(Tin học|Công nghệ)\]\s*/, ""),
                ),
                bold: false,
              }),
            ],
          }),
          ...q.options.map((o, i) =>
            line(`${q.kind === "choice" ? "ABCD"[i] : "abcd"[i]}) ${o}`),
          ),
          ...(q.kind === "essay"
            ? [
                line(
                  "................................................................................................",
                ),
              ]
            : []),
        );
      }
    }
    if (part === "answers") {
      if (english && a.listeningScript)
        children.push(
          line("KỊCH BẢN NGHE — GIÁO VIÊN ĐỌC, KHÔNG IN VÀO ĐỀ HỌC SINH", true),
          ...lines(a.listeningScript),
        );
      children.push(
        line(
          m.grade <= 5
            ? "Tiểu học: kết quả toàn bài không cho điểm thập phân. Giáo viên quyết định biểu điểm phù hợp; ứng dụng không tự áp dụng công thức làm tròn."
            : "Giáo viên thẩm định lời giải và biểu điểm trước khi sử dụng.",
        ),
      );
      if (m.cells.some((c) => c.kind === "trueFalse"))
        children.push(
          line(
            m.scoring === "tiered"
              ? "Đúng/Sai 1 điểm/câu: đúng 0/1/2/3/4 ý được 0/0,1/0,25/0,5/1 điểm (cấu hình tham khảo THPT)."
              : "Đúng/Sai: chấm tuyến tính, mỗi ý đúng được 1/4 điểm câu.",
          ),
        );
      for (const q of a.questions)
        children.push(
          line(
            `Câu ${q.id}. ${formatPoints(q.points)} điểm${m.subject === "Tin học và Công nghệ" ? " · " + m.cells.find((c) => c.id === q.cellId)?.topic : ""}`,
            true,
          ),
          ...lines(`${english ? "Answer" : "Đáp án"}: ${q.answer}`),
          ...lines(q.rubric),
        );
    }
    children.push(
      line(
        english && part === "exam"
          ? "Reviewed by the teacher."
          : "Đã được giáo viên xác nhận rà soát trên ứng dụng. Nội dung chuyên môn và việc bảo mật do người sử dụng chịu trách nhiệm.",
      ),
    );
  }
  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: "Times New Roman", size: 24 },
          paragraph: { spacing: { after: 100 } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1134, bottom: 1134, left: 1440, right: 1134 },
          },
        },
        children,
      },
    ],
  });
  return new Uint8Array(await Packer.toArrayBuffer(doc));
}
export async function downloadWord(draft: ExamDraft, part: WordPart) {
  const bytes = await examWord(draft, part);
  const url = URL.createObjectURL(
    new Blob([bytes as BlobPart], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `lopso-${draft.matrix.subject}-lop-${draft.matrix.grade}-${part}.docx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
