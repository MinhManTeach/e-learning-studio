import { periodicSubjects, primaryPreset, isReadingSubject } from "./primary";
import { formatPoints } from "./format";
import { z } from "zod";
export const kinds = ["choice", "trueFalse", "short", "essay"] as const;
export const kindNames = {
  choice: "Nhiều lựa chọn",
  trueFalse: "Đúng / Sai (4 ý)",
  short: "Trả lời ngắn",
  essay: "Tự luận",
};
export const levels = ["know", "understand", "apply"] as const;
export const levelNames = {
  know: "Biết / Mức 1",
  understand: "Hiểu / Mức 2",
  apply: "Vận dụng / Mức 3",
};
const text = z.string().trim().min(1).max(6000);
export const cellSchema = z.object({
  id: z.string().min(1).max(80),
  topic: text,
  kind: z.enum(kinds),
  level: z.enum(levels),
  count: z.number().int().min(1).max(40),
  points: z.number().positive().max(10),
});
export const matrixSchema = z.object({
  grade: z.number().int().min(1).max(9),
  subject: text,
  term: text,
  minutes: z.number().int().min(15).max(180),
  school: z.string().max(200),
  department: z.string().max(200),
  topics: text,
  curriculumOutcomes: z.array(text).max(100).optional(),
  scoring: z.enum(["linear", "tiered"]),
  cells: z.array(cellSchema).min(1).max(60),
});
export type Matrix = z.infer<typeof matrixSchema>;
export type Cell = z.infer<typeof cellSchema>;
export const questionSchema = z.object({
  id: z.number().int().positive(),
  cellId: z.string().min(1),
  kind: z.enum(kinds),
  level: z.enum(levels),
  points: z.number().positive().max(10),
  requirement: text,
  prompt: text,
  options: z.array(text).max(4),
  answer: text,
  rubric: text,
});
export const answerSchema = z.object({
  questions: z.array(questionSchema).min(1).max(80),
  reading: z.string().max(15000),
  readingSource: z.string().max(1000),
  listeningScript: z.string().max(15000).optional(),
});
/** Restrict the generated literal to teacher-selected outcomes; empty preserves legacy free text. */
export function examAnswerSchema(outcomes: string[] = []) {
  const values = [...new Set(outcomes)];
  return values.length
    ? answerSchema.extend({
        questions: z
          .array(
            questionSchema.extend({
              requirement: z.enum(values as [string, ...string[]]),
            }),
          )
          .min(1)
          .max(80),
      })
    : answerSchema;
}
export type ExamAnswer = z.infer<typeof answerSchema>;
export type ExamDraft = {
  id: string;
  updatedAt: string;
  matrix: Matrix;
  answer?: ExamAnswer;
  reviewed: boolean;
};
export function matrixErrors(input: unknown): string[] {
  const parsed = matrixSchema.safeParse(input);
  if (!parsed.success) return ["Điền đủ thông tin, số câu và điểm hợp lệ."];
  const m = parsed.data,
    errors: string[] = [];
  if (m.grade <= 5 && !periodicSubjects(m.grade, m.term).includes(m.subject))
    errors.push(
      "Môn học hoặc kỳ kiểm tra không áp dụng cho lớp này theo bảng kiểm tra định kỳ tiểu học.",
    );
  if (
    m.grade <= 5 &&
    m.subject === "Tin học và Công nghệ" &&
    m.cells.some(
      (c) => !["Tin học", "Công nghệ"].some((part) => c.topic.startsWith(part)),
    )
  )
    errors.push(
      "Mỗi ô phải ghi rõ phần Tin học hoặc Công nghệ ở đầu nội dung.",
    );
  if (
    m.grade <= 5 &&
    m.subject === "Tiếng Việt" &&
    (m.cells.some((c) => !["Đọc hiểu", "Viết"].includes(c.topic)) ||
      !["Đọc hiểu", "Viết"].every((t) => m.cells.some((c) => c.topic === t)))
  )
    errors.push(
      "Tiếng Việt cần hai phần Đọc hiểu và Viết, giữ tên phần ở ô ma trận.",
    );
  if (new Set(m.cells.map((c) => c.id)).size !== m.cells.length)
    errors.push("Mã ô ma trận phải khác nhau.");
  if (Math.abs(m.cells.reduce((s, c) => s + c.points, 0) - 10) > 1e-6)
    errors.push("Tổng điểm ma trận phải bằng 10.");
  if (m.cells.reduce((s, c) => s + c.count, 0) > 80)
    errors.push("Tối đa 80 câu mỗi đề.");
  if (levels.some((l) => !m.cells.some((c) => c.level === l)))
    errors.push("Cần có đủ ba mức độ.");
  if (m.grade <= 5 && m.cells.some((c) => c.kind === "trueFalse"))
    errors.push(
      "Tiểu học: dùng dạng nhiều lựa chọn, trả lời ngắn hoặc tự luận; không dùng mẫu Đúng/Sai 4 ý THPT.",
    );
  if (
    m.scoring === "tiered" &&
    m.cells.some(
      (c) => c.kind === "trueFalse" && Math.abs(c.points / c.count - 1) > 1e-6,
    )
  )
    errors.push("Chấm phân bậc cần mỗi câu Đúng/Sai có 1 điểm.");
  return errors;
}
const sup: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "-": "⁻",
};
/** x^2 → x², x^(-1) → x⁻¹: AI output is plain text and Word shows it as typed. */
export const superscripts = (t: string) =>
  t.replace(/\^\(?(-?\d+)\)?/g, (_, d: string) =>
    [...d].map((c) => sup[c]).join(""),
  );
/** "A. 7", "a) Mệnh đề" → "7", "Mệnh đề": the exporter adds its own labels. */
export const stripLabel = (t: string) =>
  t.replace(/^\s*[A-Da-d]\s*[.):]\s*/, "");
/** Tidy AI wording without changing what was asked: labels, exponents, repeated statements. */
export function tidyAnswer(a: ExamAnswer): ExamAnswer {
  return {
    ...a,
    questions: a.questions.map((q) => {
      const options = q.options.map((o) => superscripts(stripLabel(o).trim()));
      let prompt = q.prompt;
      if (q.kind === "trueFalse")
        prompt = prompt
          .split("\n")
          .filter((line) => {
            const body = stripLabel(line).trim();
            return !q.options.some((o) => stripLabel(o).trim() === body);
          })
          .join("\n")
          .trim();
      return {
        ...q,
        prompt: superscripts(prompt),
        options,
        rubric: superscripts(q.rubric),
        requirement: superscripts(q.requirement),
      };
    }),
  };
}
export function validateAnswer(matrix: Matrix, input: unknown): ExamAnswer {
  if (matrixErrors(matrix).length) throw new Error("AI_INPUT");
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) throw new Error("AI_EXAM_MISMATCH");
  const selected = matrix.curriculumOutcomes || [];
  if (
    selected.length &&
    parsed.data.questions.some((q) => !selected.includes(q.requirement))
  )
    throw new Error("AI_OUTCOME_MISMATCH");
  const a = tidyAnswer(parsed.data);
  if (selected.length)
    a.questions = a.questions.map((q, i) => ({
      ...q,
      requirement: parsed.data.questions[i].requirement,
    }));
  if (
    a.questions.length !== matrix.cells.reduce((s, c) => s + c.count, 0) ||
    new Set(a.questions.map((q) => q.id)).size !== a.questions.length
  )
    throw new Error("AI_EXAM_MISMATCH");
  if (a.questions.some((q, i) => q.id !== i + 1))
    throw new Error("AI_EXAM_MISMATCH");
  for (const c of matrix.cells) {
    const qs = a.questions.filter((q) => q.cellId === c.id);
    if (
      qs.length !== c.count ||
      qs.some(
        (q) =>
          q.kind !== c.kind ||
          q.level !== c.level ||
          Math.abs(q.points - c.points / c.count) > 1e-6,
      )
    )
      throw new Error("AI_EXAM_MISMATCH");
  }
  for (const q of a.questions) {
    if (!matrix.cells.some((c) => c.id === q.cellId))
      throw new Error("AI_EXAM_MISMATCH");
    if (
      q.kind === "choice" &&
      (q.options.length !== 4 ||
        new Set(q.options).size !== 4 ||
        !/^[ABCD]$/.test(q.answer))
    )
      throw new Error("AI_EXAM_MISMATCH");
    if (
      q.kind === "trueFalse" &&
      (q.options.length !== 4 || !/^[ĐS]{4}$/.test(q.answer))
    )
      throw new Error("AI_EXAM_MISMATCH");
    if ((q.kind === "essay" || q.kind === "short") && q.options.length)
      throw new Error("AI_EXAM_MISMATCH");
  }
  if (
    isReadingSubject(matrix.subject) &&
    (!a.reading.trim() || !a.readingSource.trim())
  )
    throw new Error("AI_EXAM_MISMATCH");
  if (
    matrix.grade <= 5 &&
    matrix.subject === "Ngoại ngữ 1" &&
    matrix.cells.some((c) => c.topic === "Listening") &&
    !a.listeningScript?.trim()
  )
    throw new Error("AI_EXAM_MISMATCH");
  if (
    matrix.grade <= 5 &&
    matrix.subject === "Ngoại ngữ 1" &&
    matrix.cells.some((c) => c.topic === "Reading") &&
    (!a.reading.trim() || !a.readingSource.trim())
  )
    throw new Error("AI_EXAM_MISMATCH");
  return a;
}
export function preset(
  grade = 5,
  subject = "Toán",
  term = "Cuối học kỳ I",
): Matrix {
  if (grade <= 5) return primaryPreset(grade, subject, term);
  const primary = grade <= 5,
    literature = subject === "Ngữ văn";
  const rows: Array<[Cell["kind"], Cell["level"], number, number]> = literature
    ? [
        ["essay", "know", 2, 2],
        ["essay", "understand", 2, 2],
        ["essay", "apply", 1, 6],
      ]
    : primary
      ? [
          ["choice", "know", 4, 4],
          ["essay", "understand", 2, 4],
          ["essay", "apply", 1, 2],
        ]
      : [
          ["choice", "know", 8, 2],
          ["choice", "understand", 4, 1],
          ["trueFalse", "know", 1, 1],
          ["trueFalse", "understand", 1, 1],
          ["short", "know", 2, 1],
          ["short", "understand", 2, 1],
          ["essay", "apply", 3, 3],
        ];
  return {
    grade,
    subject,
    term: "Cuối học kỳ I",
    minutes: primary ? 40 : 90,
    school: "",
    department: "",
    topics: literature
      ? "Đọc hiểu; Viết"
      : subject !== "Toán"
        ? ""
        : grade <= 2
          ? "Số và phép tính trong phạm vi đã học"
          : grade <= 4
            ? "Số tự nhiên; Phân số; Đo lường"
            : primary
              ? "Số thập phân; Đo lường; Hình học"
              : grade <= 7
                ? "Số hữu tỉ; Hình học"
                : "Đa thức; Hằng đẳng thức; Tứ giác",
    scoring: "linear",
    cells: rows.map(([kind, level, count, points], i) => ({
      id: `c${i + 1}`,
      topic: literature
        ? i === 2
          ? "Viết"
          : "Đọc hiểu"
        : subject !== "Toán"
          ? "Nội dung giáo viên chọn"
          : grade <= 2
            ? "Số và phép tính"
            : grade <= 4
              ? "Số tự nhiên và phân số"
              : primary
                ? "Số thập phân"
                : grade <= 7
                  ? "Số hữu tỉ"
                  : "Đa thức",
      kind,
      level,
      count,
      points,
    })),
  };
}
export function summaries(m: Matrix) {
  return levels.map((level) => ({
    level,
    points: m.cells
      .filter((c) => c.level === level)
      .reduce((s, c) => s + c.points, 0),
  }));
}
export function trueFalseScore(
  correct: number,
  points: number,
  mode: Matrix["scoring"],
) {
  if (!Number.isInteger(correct) || correct < 0 || correct > 4)
    throw new Error("Số ý đúng không hợp lệ");
  return mode === "tiered"
    ? [0, 0.1, 0.25, 0.5, 1][correct] * points
    : (correct / 4) * points;
}

/** Cross table keeps the question allocation visible before spending a use. */
export function matrixRows(m: Matrix): string[][] {
  let next = 1;
  const numbered = m.cells.map((c) => {
    const start = next;
    next += c.count;
    return {
      ...c,
      numbers: c.count === 1 ? `C${start}` : `C${start}–C${next - 1}`,
    };
  });
  return [...new Set(m.cells.map((c) => c.topic))].map((topic) => [
    topic,
    ...levels.map(
      (l) =>
        numbered
          .filter((c) => c.topic === topic && c.level === l)
          .map(
            (c) =>
              `${kindNames[c.kind]}: ${c.count} câu (${c.numbers}); ${formatPoints(c.points)} điểm`,
          )
          .join("\n") || "—",
    ),
    `${m.cells.filter((c) => c.topic === topic).reduce((s, c) => s + c.count, 0)} câu; ${formatPoints(
      m.cells
        .filter((c) => c.topic === topic)
        .reduce((s, c) => s + c.points, 0),
    )} điểm`,
  ]);
}
