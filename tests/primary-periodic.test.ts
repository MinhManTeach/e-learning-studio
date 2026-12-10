import { expect, it, vi } from "vitest";
import { unzipSync, strFromU8 } from "fflate";
import {
  periodicSubjects,
  periodicTerms,
  primarySubjects,
  periodicSelection,
  subjectInstruction,
  examTerms,
} from "../src/exam/primary";
import {
  preset,
  matrixErrors,
  validateAnswer,
  type ExamAnswer,
  type Matrix,
} from "../src/exam/model";
import { examWord } from "../src/exam/word";
import { lessonsFor } from "../src/curriculum/books";
import titles from "../src/curriculum/primaryBooks.json";
import { verbatimOutcomes } from "../src/curriculum/verbatim";
import { generateExam } from "../server/exam";
function answer(m: Matrix): ExamAnswer {
  const questions = m.cells.flatMap((c) =>
    Array.from({ length: c.count }, () => ({
      id: 0,
      cellId: c.id,
      kind: c.kind,
      level: c.level,
      points: c.points / c.count,
      requirement: "YCCĐ giáo viên nhập",
      prompt: "A new sample task.",
      options: c.kind === "choice" ? ["One", "Two", "Three", "Four"] : [],
      answer: c.kind === "choice" ? "A" : "A sample answer.",
      rubric: "Giáo viên kiểm tra theo yêu cầu.",
    })),
  );
  questions.forEach((q, i) => (q.id = i + 1));
  return {
    questions,
    reading: "A newly written reading passage.",
    readingSource: "AI-created sample, not a textbook quotation.",
    listeningScript: "Listen: The school library opens at eight.",
  };
}
it("matches every grade/term/subject combination in the supplied periodic-assessment table", () => {
  for (let grade = 1; grade <= 5; grade++)
    for (const term of examTerms) {
      const mid = term.startsWith("Giữa");
      const expected = mid
        ? grade >= 4
          ? ["Toán", "Tiếng Việt"]
          : []
        : grade <= 2
          ? ["Toán", "Tiếng Việt"]
          : grade === 3
            ? ["Toán", "Tiếng Việt", "Ngoại ngữ 1", "Tin học và Công nghệ"]
            : [...primarySubjects];
      expect(periodicSubjects(grade, term)).toEqual(expected);
      for (const subject of primarySubjects) {
        const m = preset(grade, subject, term);
        expect(matrixErrors(m).length === 0).toBe(expected.includes(subject));
      }
    }
  expect(periodicTerms(3)).toEqual(["Cuối học kỳ I", "Cuối năm học"]);
  expect(periodicSubjects(5, "tự chọn")).toEqual([]);
});
it("resets grade and term atomically instead of retaining unavailable subjects", () => {
  const science = preset(5, "Khoa học");
  expect(periodicSelection(science, { grade: 3 }).subject).toBe("Toán");
  expect(periodicSelection(science, { term: "Giữa học kỳ I" }).subject).toBe(
    "Toán",
  );
  expect(
    periodicSelection(preset(5, "Tiếng Việt", "Giữa học kỳ II"), { grade: 2 })
      .term,
  ).toBe("Cuối học kỳ I");
});
it.each(primarySubjects)(
  "has a dedicated editable ten-point, three-level primary template for %s",
  (subject) => {
    const m = preset(5, subject);
    expect(matrixErrors(m)).toEqual([]);
    expect(m.cells.reduce((s, c) => s + c.points, 0)).toBe(10);
    expect([...new Set(m.cells.map((c) => c.level))].sort()).toEqual([
      "apply",
      "know",
      "understand",
    ]);
    expect(
      m.cells.every(
        (c) => c.kind !== "trueFalse" && Number.isInteger(c.points / c.count),
      ),
    ).toBe(true);
    if (subject === "Tiếng Việt")
      expect([...new Set(m.cells.map((c) => c.topic))]).toEqual([
        "Đọc hiểu",
        "Viết",
      ]);
    if (subject === "Tin học và Công nghệ")
      for (const part of ["Tin học", "Công nghệ"])
        expect(
          m.cells
            .filter((c) => c.topic === part)
            .reduce((s, c) => s + c.points, 0),
        ).toBe(5);
    if (subject === "Ngoại ngữ 1")
      expect([...new Set(m.cells.map((c) => c.topic))]).toEqual([
        "Listening",
        "Reading",
        "Writing",
      ]);
    expect(validateAnswer(m, answer(m)).questions.length).toBe(
      m.cells.reduce((s, c) => s + c.count, 0),
    );
  },
);
it("requires reading text for Vietnamese and both scripts for English; rejects unlabeled technology cells", () => {
  const tv = preset(5, "Tiếng Việt");
  expect(() => validateAnswer(tv, { ...answer(tv), reading: "" })).toThrow();
  const en = preset(3, "Ngoại ngữ 1");
  expect(() =>
    validateAnswer(en, { ...answer(en), listeningScript: "" }),
  ).toThrow();
  expect(() => validateAnswer(en, { ...answer(en), reading: "" })).toThrow();
  const tech = preset(4, "Tin học và Công nghệ");
  tech.cells[0].topic = "Không rõ phần";
  expect(matrixErrors(tech).join()).toContain("Tin học hoặc Công nghệ");
});
it("imports only 337 book titles and provenance, preserves review flags and keeps title provenance separate from the verbatim YCCĐ dataset", () => {
  expect(titles).toHaveLength(337);
  expect(verbatimOutcomes).toHaveLength(483);
  expect(JSON.stringify(titles)).not.toContain("yccd_tt32_2018");
  expect(titles.every((l) => l.needsReview)).toBe(true);
  for (const subject of primarySubjects.filter((s) => s !== "Toán"))
    for (const grade of [4, 5])
      expect(lessonsFor(subject, grade).length).toBeGreaterThan(0);
  expect(lessonsFor("Khoa học", 3)).toEqual([]);
});
it("exports Vietnamese reading/writing and notes oral reading, keeps English listening script teacher-only, labels technology questions", async () => {
  for (const subject of ["Tiếng Việt", "Ngoại ngữ 1", "Tin học và Công nghệ"]) {
    const matrix = preset(5, subject),
      draft = {
        id: "sample",
        updatedAt: "2026-12-10",
        matrix,
        answer: answer(matrix),
        reviewed: true,
      };
    const doc = unzipSync(await examWord(draft, "exam")),
      xml = strFromU8(doc["word/document.xml"]);
    if (subject === "Tiếng Việt") {
      expect(xml).toContain("I. ĐỌC HIỂU");
      expect(xml).toContain("II. VIẾT");
      expect(xml).toContain("Đọc thành tiếng");
    }
    if (subject === "Ngoại ngữ 1") {
      expect(xml).toContain("Question 1");
      expect(xml).not.toContain("The school library opens at eight");
      const marking = unzipSync(await examWord(draft, "answers"));
      expect(strFromU8(marking["word/document.xml"])).toContain(
        "The school library opens at eight",
      );
    }
    if (subject === "Tin học và Công nghệ") {
      expect(xml).toContain("[Tin học]");
      expect(xml).toContain("[Công nghệ]");
    }
  }
});
it("passes per-subject instructions through the Claude adapter with compatible structured schema", async () => {
  const matrix = preset(5, "Tiếng Việt");
  const transport = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const wire = JSON.parse(String(init?.body));
    expect(wire.system).toContain(subjectInstruction(matrix));
    expect(wire.system).toContain("ngữ liệu đọc hiểu MỚI");
    const visit = (v: unknown) => {
      if (!v || typeof v !== "object") return;
      for (const [key, value] of Object.entries(v)) {
        expect([
          "maxItems",
          "minLength",
          "maxLength",
          "minimum",
          "maximum",
        ]).not.toContain(key);
        if (key === "minItems") expect(Number(value)).toBeLessThanOrEqual(1);
        visit(value);
      }
    };
    visit(wire.output_config.format.schema);
    return new Response(
      JSON.stringify({
        stop_reason: "end_turn",
        content: [{ type: "text", text: JSON.stringify(answer(matrix)) }],
        usage: { input_tokens: 1, output_tokens: 2 },
      }),
    );
  });
  await generateExam(
    { provider: "anthropic", apiKey: "sk-ant-test" },
    matrix,
    undefined,
    transport as typeof fetch,
  );
  expect(transport).toHaveBeenCalledOnce();
  expect(subjectInstruction(preset(3, "Ngoại ngữ 1"))).toContain(
    "MUST be in English",
  );
  expect(subjectInstruction(preset(4, "Tin học và Công nghệ"))).toContain(
    "[Công nghệ]",
  );
});

it("keeps Vietnamese sections when handing a lesson to the exam studio", async () => {
  const { createProject } = await import("../src/model/factories");
  const { lessonExamMatrix } = await import("../src/curriculum/examBridge");
  const lesson = createProject("Bài minh họa");
  lesson.metadata.subject = "Tiếng Việt";
  lesson.metadata.grade = "5";
  lesson.metadata.curriculumGrade = "5";
  lesson.metadata.topic = "Bài giáo viên chọn";
  lesson.objectives.curriculumOutcomes = ["YCCĐ nguyên văn giáo viên nhập"];
  const m = lessonExamMatrix(lesson);
  expect(m.topics).toBe("Bài giáo viên chọn");
  expect([...new Set(m.cells.map((c) => c.topic))]).toEqual([
    "Đọc hiểu",
    "Viết",
  ]);
  expect(matrixErrors(m)).toEqual([]);
  expect(m.curriculumOutcomes).toEqual(lesson.objectives.curriculumOutcomes);
});
