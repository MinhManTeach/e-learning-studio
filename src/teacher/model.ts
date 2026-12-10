import { z } from "zod";
export const BOOK = "Kết nối tri thức với cuộc sống";
export const contextSchema = z.object({
  subject: z.string().trim().min(1).max(100),
  grade: z.number().int().min(1).max(9),
  topic: z.string().trim().min(1).max(500),
  outcomes: z.array(z.string().trim().min(1).max(6000)).min(1).max(100),
  book: z.literal(BOOK),
});
export type Context = z.infer<typeof contextSchema>;
export const categories = [
  "subject",
  "qualities",
  "competencies",
  "commentOnly",
  "conduct",
  "learning",
] as const;
export type Category = (typeof categories)[number];
export const categoryLabels: Record<Category, string> = {
  subject: "Môn học / HĐGD",
  qualities: "Phẩm chất",
  competencies: "Năng lực",
  commentOnly: "Môn chỉ đánh giá bằng nhận xét",
  conduct: "Kết quả rèn luyện",
  learning: "Kết quả học tập",
};
export function allowedCategories(grade: number): Category[] {
  return grade <= 5
    ? ["subject", "qualities", "competencies"]
    : ["subject", "commentOnly", "conduct", "learning"];
}
export function levels(grade: number, category: Category): string[] {
  if (!allowedCategories(grade).includes(category))
    throw new Error("Loại đánh giá không phù hợp cấp học.");
  if (grade <= 5)
    return category === "subject"
      ? ["Hoàn thành tốt", "Hoàn thành", "Chưa hoàn thành"]
      : ["Tốt", "Đạt", "Cần cố gắng"];
  if (category === "subject") return ["Góp ý thường xuyên"];
  return category === "commentOnly"
    ? ["Đạt", "Chưa đạt"]
    : ["Tốt", "Khá", "Đạt", "Chưa đạt"];
}
export const evidenceOptions = [
  "Chưa có minh chứng cụ thể",
  "Thực hiện nhiệm vụ độc lập",
  "Hoàn thành khi được hướng dẫn",
  "Cần luyện tập thêm",
  "Hợp tác và chia sẻ với bạn",
] as const;
export const worksheetSchema = z.object({
  title: z.string().min(1).max(300),
  tasks: z
    .array(
      z.object({
        outcome: z.string().min(1).max(6000),
        instruction: z.string().min(1).max(4000),
        answer: z.string().min(1).max(4000),
      }),
    )
    .min(1)
    .max(12),
});
export function worksheetOutputSchema(outcomes: string[] = []) {
  const values = [...new Set(outcomes)];
  return values.length
    ? worksheetSchema.extend({
        tasks: z
          .array(
            worksheetSchema.shape.tasks.element.extend({
              outcome: z.enum(values as [string, ...string[]]),
            }),
          )
          .min(1)
          .max(12),
      })
    : worksheetSchema;
}
export type Worksheet = z.infer<typeof worksheetSchema>;
export const teacherInputSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("worksheet"), context: contextSchema }),
  z.object({
    kind: z.literal("feedback"),
    context: contextSchema,
    category: z.enum(categories),
    students: z
      .array(
        z.object({
          id: z.string().regex(/^HS\d{3}$/),
          level: z.string().max(50),
          evidence: z.enum(evidenceOptions),
        }),
      )
      .min(1)
      .max(200),
  }),
]);
export const commentsSchema = z.object({
  comments: z
    .array(
      z.object({ id: z.string(), text: z.string().trim().min(1).max(1000) }),
    )
    .min(1)
    .max(200),
});
export type Student = {
  id: string;
  name: string;
  level: string;
  evidence: (typeof evidenceOptions)[number];
  comment: string;
};
/** Paste ONE name column. Other columns never enter AI payloads. */
export function parseRoster(text: string, level: string): Student[] {
  const names = text
    .split(/\r?\n/)
    .map((l) => l.split("\t")[0].trim())
    .filter(Boolean);
  if (!names.length || names.length > 200)
    throw new Error("Dán từ 1 đến 200 tên, mỗi dòng một học sinh.");
  if (names.some((n) => n.length > 150))
    throw new Error("Mỗi họ tên tối đa 150 ký tự.");
  return names.map((name, i) => ({
    id: `HS${String(i + 1).padStart(3, "0")}`,
    name,
    level,
    evidence: evidenceOptions[0],
    comment: "",
  }));
}
export function feedbackPayload(
  context: Context,
  category: Category,
  students: Student[],
) {
  if (students.some((s) => !levels(context.grade, category).includes(s.level)))
    throw new Error("Chọn mức đánh giá cho từng học sinh trước khi gọi AI.");
  return teacherInputSchema.parse({
    kind: "feedback",
    context,
    category,
    students: students.map(({ id, level, evidence }) => ({
      id,
      level,
      evidence,
    })),
  });
}
export function validateTeacherResult(body: unknown, result: unknown) {
  const input = teacherInputSchema.parse(body);
  if (input.kind === "worksheet") {
    const out = worksheetSchema.parse(result);
    if (out.tasks.some((t) => !input.context.outcomes.includes(t.outcome)))
      throw new Error("AI_OUTCOME_MISMATCH");
    if (
      out.tasks.some((t) => !input.context.outcomes.includes(t.outcome)) ||
      input.context.outcomes.some(
        (o) => !out.tasks.some((t) => t.outcome === o),
      )
    )
      throw new Error("AI_OUTPUT");
    return out;
  }
  if (
    input.students.some(
      (s) => !levels(input.context.grade, input.category).includes(s.level),
    )
  )
    throw new Error("AI_INPUT");
  if (new Set(input.students.map((s) => s.id)).size !== input.students.length)
    throw new Error("AI_INPUT");
  const out = commentsSchema.parse(result);
  if (
    out.comments.length !== input.students.length ||
    new Set(out.comments.map((c) => c.id)).size !== input.students.length ||
    out.comments.some((c) => !input.students.some((s) => s.id === c.id))
  )
    throw new Error("AI_OUTPUT");
  return out;
}
