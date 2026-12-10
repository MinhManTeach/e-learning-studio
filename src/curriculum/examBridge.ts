import { matrixSchema, preset } from "../exam/model";
import type { LessonProject } from "../model/schema";
export const examHandoffKey = "lopso:lesson-exam-yccd:v1:";
export function lessonExamMatrix(project: LessonProject) {
  const grade = Number(
    project.metadata.curriculumGrade || project.metadata.grade,
  );
  if (!Number.isInteger(grade) || grade < 1 || grade > 9)
    throw new Error("Chọn lớp từ 1 đến 9 trước khi chuyển sang soạn đề.");
  const m = preset(grade, project.metadata.subject || "Toán");
  const topic = project.metadata.topic || project.metadata.projectTitle;
  return matrixSchema.parse({
    ...m,
    topics: topic,
    cells: ["Tiếng Việt", "Tin học và Công nghệ", "Ngoại ngữ 1"].includes(
      m.subject,
    )
      ? m.cells
      : m.cells.map((c) => ({ ...c, topic })),
    curriculumOutcomes: project.objectives.curriculumOutcomes,
  });
}
/** Short-lived one-time handoff works across a new tab with noopener. */
export function consumeLessonExam(
  storage: Pick<Storage, "getItem" | "removeItem">,
  token: string,
) {
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(token)) return undefined;
  const key = examHandoffKey + token;
  const raw = storage.getItem(key);
  if (!raw) return undefined;
  storage.removeItem(key);
  try {
    const data = JSON.parse(raw);
    if (typeof data.expires !== "number" || data.expires < Date.now())
      return undefined;
    return matrixSchema.parse(data.matrix);
  } catch {
    return undefined;
  }
}
