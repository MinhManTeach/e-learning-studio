import type { LessonProject } from "../model/schema";
import { BOOK, contextSchema } from "./model";
export const teacherHandoffKey = "lopso:teacher-material:v1:";
export function openWorksheet(project: LessonProject) {
  const context = contextSchema.parse({
    subject: project.metadata.subject,
    grade: Number(project.metadata.curriculumGrade || project.metadata.grade),
    topic: project.metadata.topic,
    outcomes: project.objectives.curriculumOutcomes,
    book: BOOK,
  });
  const token = crypto.randomUUID();
  localStorage.setItem(
    teacherHandoffKey + token,
    JSON.stringify({ context, expires: Date.now() + 3600000 }),
  );
  window.open(
    `/giao-vien?teacherMaterial=${token}#phieu-hoc-tap`,
    "_blank",
    "noopener",
  );
}
export function consumeTeacherContext(
  storage: Pick<Storage, "getItem" | "removeItem">,
  token: string,
) {
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(token)) return;
  const key = teacherHandoffKey + token,
    raw = storage.getItem(key);
  if (!raw) return;
  storage.removeItem(key);
  try {
    const data = JSON.parse(raw);
    if (typeof data.expires !== "number" || data.expires < Date.now()) return;
    return contextSchema.parse(data.context);
  } catch {
    return;
  }
}
