import { createSlide } from "../model/factories";
import { parseProject, type LessonProject } from "../model/schema";

export const cleanOutcomes = (lines: string[]) => [
  ...new Set(lines.map((s) => s.trim()).filter(Boolean)),
];
/** One managed page; imported/manual objectives pages are never overwritten. */
export function syncCurriculumPage(project: LessonProject): LessonProject {
  const outcomes = cleanOutcomes(project.objectives.curriculumOutcomes);
  let id = project.objectives.curriculumPageId || `yccd-${project.projectId}`;
  if (project.slides.some((s) => s.id === id && s.type !== "objectives"))
    id = `yccd-${crypto.randomUUID()}`;
  const existing = project.slides.find(
    (s) => s.id === id && s.type === "objectives",
  );
  if (!outcomes.length)
    return {
      ...project,
      objectives: {
        ...project.objectives,
        curriculumOutcomes: [],
        curriculumPageId: undefined,
        curriculumSource: undefined,
      },
      slides: project.slides.filter(
        (s) =>
          s.id !== project.objectives.curriculumPageId ||
          s.type !== "objectives",
      ),
    };
  const page =
    existing?.type === "objectives" ? existing : createSlide("objectives");
  const updated = {
    ...page,
    id,
    title: "Yêu cầu cần đạt",
    data: {
      ...page.data,
      learningOutcomes: outcomes,
      icons: outcomes.map(() => "✓"),
    },
  };
  const slides = existing
    ? project.slides.map((s) => (s.id === id ? updated : s))
    : [...project.slides];
  if (!existing)
    slides.splice(slides[0]?.type === "welcome" ? 1 : 0, 0, updated);
  return parseProject({
    ...project,
    objectives: {
      ...project.objectives,
      curriculumOutcomes: outcomes,
      curriculumPageId: id,
    },
    slides,
  });
}
