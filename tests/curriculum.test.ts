import { expect, it } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import catalog from "../src/curriculum/math2018.json";
import { syncCurriculumPage } from "../src/curriculum/lesson";
import {
  consumeLessonExam,
  examHandoffKey,
  lessonExamMatrix,
} from "../src/curriculum/examBridge";
import { createProject, createSlide } from "../src/model/factories";
import { parseProject } from "../src/model/schema";
import { editorReducer, editorState } from "../src/editor/reducer";
import { lessonRequest } from "../src/ai/request";
import { designLesson } from "../server/studio";
import { buildLessonPackage } from "../src/export/package";
import { readPlayerData } from "../src/export/playerData";

function lesson() {
  const p = createProject("Cộng số thập phân — Toán 5");
  p.metadata = {
    ...p.metadata,
    subject: "Toán",
    grade: "5",
    curriculumGrade: "5",
    topic: "Các phép tính với số thập phân",
  };
  p.objectives.curriculumOutcomes = [
    ...catalog.topics.find(
      (t) => t.grade === 5 && t.topic === p.metadata.topic,
    )!.outcomes,
  ];
  return p;
}
it("covers all nine grades, with unique topics and page-level source references", () => {
  expect([...new Set(catalog.topics.map((t) => t.grade))]).toEqual([
    1, 2, 3, 4, 5, 6, 7, 8, 9,
  ]);
  expect(new Set(catalog.topics.map((t) => t.id)).size).toBe(
    catalog.topics.length,
  );
  expect(catalog.source.sha256).toMatch(/^[a-f0-9]{64}$/);
  for (const t of catalog.topics) {
    expect(t.outcomes.length).toBeGreaterThan(0);
    expect(t.page).toBeGreaterThanOrEqual(21);
    expect(t.page).toBeLessThanOrEqual(78);
  }
});
it("adds one managed objectives page, preserves manual pages, updates and removes without duplicates", () => {
  const p = lesson(),
    manual = createSlide("objectives");
  manual.data.learningOutcomes = ["Mục tiêu riêng"];
  p.slides.push(manual);
  const a = syncCurriculumPage(p),
    b = syncCurriculumPage(a);
  expect(b.slides.map((s) => s.id)).toEqual(a.slides.map((s) => s.id));
  expect(b.slides[1]).toMatchObject({
    type: "objectives",
    data: { learningOutcomes: p.objectives.curriculumOutcomes },
  });
  expect(b.slides.find((s) => s.id === manual.id)).toEqual(manual);
  const c = syncCurriculumPage({
    ...b,
    objectives: {
      ...b.objectives,
      curriculumOutcomes: [" Đã chỉnh sửa ", "Đã chỉnh sửa", ""],
    },
  });
  expect(c.slides[1]).toMatchObject({
    data: { learningOutcomes: ["Đã chỉnh sửa"] },
  });
  const d = syncCurriculumPage({
    ...c,
    objectives: { ...c.objectives, curriculumOutcomes: [] },
  });
  expect(d.slides.map((s) => s.id)).toEqual(p.slides.map((s) => s.id));
  expect(p.objectives.curriculumPageId).toBeUndefined();
});
it("keeps YCCĐ through JSON save/reload, reducer edits, deletion and undo", () => {
  const p = syncCurriculumPage(lesson());
  const saved = parseProject(JSON.parse(JSON.stringify(p)));
  expect(saved.objectives).toEqual(p.objectives);
  let state = editorReducer(editorState(saved), {
    type: "objectives",
    objectives: { ...saved.objectives, curriculumOutcomes: ["Yêu cầu đã sửa"] },
  });
  expect(state.project.slides[1]).toMatchObject({
    data: { learningOutcomes: ["Yêu cầu đã sửa"] },
  });
  state = editorReducer(state, {
    type: "delete",
    id: state.project.objectives.curriculumPageId!,
  });
  expect(state.project.objectives.curriculumOutcomes).toEqual([]);
  state = editorReducer(state, { type: "undo" });
  expect(state.project.objectives.curriculumOutcomes).toEqual([
    "Yêu cầu đã sửa",
  ]);
});
it("ships the selected YCCĐ in both SCORM editions even for an older lesson without its managed page", async () => {
  for (const scorm of ["1.2", "2004"] as const) {
    const p = lesson();
    const result = await buildLessonPackage(
      p,
      { get: async () => undefined },
      { js: "/* test player */", css: "" },
      { scorm },
    );
    const files = unzipSync(result.bytes);
    const data = readPlayerData(
      JSON.parse(
        strFromU8(files["lesson-data.js"])
          .replace(/^window\.__LESSON_PACKAGE__ = /, "")
          .replace(/;\s*$/, ""),
      ),
    );
    expect(data.project.objectives.curriculumOutcomes).toEqual(
      p.objectives.curriculumOutcomes,
    );
    expect(
      data.project.slides.find(
        (s) => s.id === data.project.objectives.curriculumPageId,
      ),
    ).toMatchObject({
      type: "objectives",
      data: { learningOutcomes: p.objectives.curriculumOutcomes },
    });
  }
});
it("sends the teacher-edited requirements through the real Claude request builder with a supported wire schema", async () => {
  const p = lesson();
  p.objectives.curriculumOutcomes = ["YCCĐ do giáo viên chỉnh sửa"];
  let sent: Record<string, any> = {};
  const transport = (async (_url: unknown, init: RequestInit) => {
    sent = JSON.parse(String(init.body));
    return new Response(
      JSON.stringify({
        stop_reason: "end_turn",
        content: [
          {
            type: "text",
            text: JSON.stringify({
              pages: [],
              activities: [],
              explanations: [],
              answers: [],
            }),
          },
        ],
      }),
    );
  }) as typeof fetch;
  await designLesson(
    { provider: "anthropic", apiKey: "sk-ant-test" },
    lessonRequest(p),
    undefined,
    transport,
    () => {},
  );
  expect(JSON.stringify(sent.messages)).toContain(
    "YCCĐ do giáo viên chỉnh sửa",
  );
  expect(sent.system).toContain("curriculumOutcomes");
  const walk = (value: unknown) => {
    if (!value || typeof value !== "object") return;
    for (const [k, v] of Object.entries(value)) {
      expect(
        ["maxItems", "minLength", "maxLength", "minimum", "maximum"].includes(
          k,
        ),
      ).toBe(false);
      if (k === "minItems") expect(Number(v)).toBeLessThanOrEqual(1);
      walk(v);
    }
  };
  walk(sent.output_config);
});
it("passes the exact lesson requirements into a one-time, expiring exam draft", () => {
  const p = lesson(),
    m = lessonExamMatrix(p);
  expect(m.curriculumOutcomes).toEqual(p.objectives.curriculumOutcomes);
  expect(m.grade).toBe(5);
  expect(m.cells.every((c) => c.topic === p.metadata.topic)).toBe(true);
  const map = new Map([
    [
      examHandoffKey + "token",
      JSON.stringify({ matrix: m, expires: Date.now() + 50000 }),
    ],
  ]);
  const storage = {
    getItem: (k: string) => map.get(k) || null,
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
  expect(consumeLessonExam(storage, "token")).toEqual(m);
  expect(consumeLessonExam(storage, "token")).toBeUndefined();
  map.set(
    examHandoffKey + "expired",
    JSON.stringify({ matrix: m, expires: 0 }),
  );
  expect(consumeLessonExam(storage, "expired")).toBeUndefined();
  map.set(examHandoffKey + "invalid", "{}");
  expect(consumeLessonExam(storage, "invalid")).toBeUndefined();
});

it("never removes a content page when older metadata contains a stale YCCĐ pointer", () => {
  const p = createProject();
  p.objectives.curriculumPageId = p.slides[0].id;
  expect(syncCurriculumPage(p).slides.map((s) => s.id)).toEqual(
    p.slides.map((s) => s.id),
  );
});
