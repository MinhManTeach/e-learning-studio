import { describe, expect, it } from "vitest";
import {
  matrixErrors,
  preset,
  validateAnswer,
  trueFalseScore,
} from "../src/exam/model";
import { examWord } from "../src/exam/word";
import { unzipSync, strFromU8 } from "fflate";
import { sampleExam } from "./fixtures/exam";
it("presets for grades 1–9 and literature have ten points and three levels", () => {
  for (let g = 1; g <= 9; g++) expect(matrixErrors(preset(g))).toEqual([]);
  expect(matrixErrors(preset(8, "Ngữ văn"))).toEqual([]);
});
it("rejects invalid totals, duplicates, missing levels and excessive questions", () => {
  const m = preset();
  m.cells[0].points = 3;
  expect(matrixErrors(m)).toContain("Tổng điểm ma trận phải bằng 10.");
  m.cells[0].id = m.cells[1].id;
  expect(matrixErrors(m).join()).toMatch("Mã ô");
  m.cells = m.cells.filter((c) => c.level !== "apply");
  expect(matrixErrors(m).join()).toMatch("ba mức");
});
it("does not ban fractional component points in primary or mandate ratios", () => {
  const m = preset();
  m.cells[0].points = 3.5;
  m.cells[1].points = 4.5;
  expect(matrixErrors(m)).toEqual([]);
});
it("checks all generated question counts, points, levels, options, answers and specification", () => {
  for (const grade of [5, 8]) {
    const d = sampleExam(grade);
    expect(validateAnswer(d.matrix, d.answer)).toEqual(d.answer);
    for (const mutate of [
      (a: any) => a.questions.pop(),
      (a: any) => (a.questions[0].points = 9),
      (a: any) => (a.questions[0].level = "apply"),
      (a: any) => a.questions[0].options.pop(),
      (a: any) => (a.questions[0].answer = "E"),
      (a: any) => (a.questions[0].requirement = ""),
      (a: any) => (a.questions[0].cellId = "unknown"),
      (a: any) => (a.questions[1].id = 1),
    ]) {
      const a = structuredClone(d.answer);
      mutate(a);
      expect(() => validateAnswer(d.matrix, a)).toThrow("AI_EXAM_MISMATCH");
    }
  }
});
it("true/false grading is selectable and bounded", () => {
  expect(trueFalseScore(2, 1, "linear")).toBe(0.5);
  expect(trueFalseScore(2, 1, "tiered")).toBe(0.25);
  expect(() => trueFalseScore(5, 1, "linear")).toThrow();
  const m = preset(8);
  m.scoring = "tiered";
  m.cells.find((c) => c.kind === "trueFalse")!.points = 0.5;
  expect(matrixErrors(m).join()).toMatch("phân bậc");
});
it("exports four genuine independent Word files and gates private documents", async () => {
  const d = sampleExam();
  d.reviewed = false;
  await expect(examWord(d, "exam")).rejects.toThrow("rà soát");
  const m = unzipSync(await examWord(d, "matrix"));
  expect(m["word/document.xml"]).toBeDefined();
  d.reviewed = true;
  for (const part of ["specification", "exam", "answers"] as const) {
    const f = unzipSync(await examWord(d, part));
    const xml = strFromU8(f["word/document.xml"]);
    expect(strFromU8(f["word/styles.xml"])).toContain("Times New Roman");
    expect(xml).toContain("Lớp 5");
    if (part === "exam") {
      expect(xml).not.toContain("Đáp án:");
      expect(xml).not.toContain("Chọn A được");
    }
    if (part === "answers") expect(xml).toContain("Đáp án:");
  }
});

import { tidyAnswer, superscripts, stripLabel } from "../src/exam/model";
import { wireSchema } from "../server/exam";
describe("dọn chữ AI trả về", () => {
  it("bỏ nhãn lựa chọn trùng và đổi số mũ", () => {
    expect(stripLabel("A. 7")).toBe("7");
    expect(stripLabel("b) Mệnh đề")).toBe("Mệnh đề");
    expect(stripLabel("Ai cũng đúng")).toBe("Ai cũng đúng");
    expect(superscripts("3x^2y - x^(-1) + cm^3")).toBe("3x²y - x⁻¹ + cm³");
  });
  it("không in mệnh đề đúng/sai hai lần", () => {
    const q = {
      id: 1,
      cellId: "c",
      kind: "trueFalse",
      level: "know",
      points: 1,
      requirement: "",
      answer: "ĐSĐS",
      rubric: "",
      prompt: "Ghi Đ hoặc S.\na) P1\nb) P2\nc) P3\nd) P4",
      options: ["a) P1", "b) P2", "c) P3", "d) P4"],
    } as const;
    const out = tidyAnswer({
      questions: [q],
      reading: "",
      readingSource: "",
    } as never);
    expect(out.questions[0].prompt).toBe("Ghi Đ hoặc S.");
    expect(out.questions[0].options).toEqual(["P1", "P2", "P3", "P4"]);
  });
  it("lược từ khoá Claude không nhận nhưng giữ tên trường", () => {
    const s = wireSchema({
      type: "object",
      properties: {
        format: { type: "string", maxLength: 5 },
        list: { type: "array", minItems: 4, maxItems: 4 },
      },
    }) as any;
    expect(s.properties.format).toEqual({ type: "string" });
    expect(s.properties.list).toEqual({ type: "array" });
  });
});
