import { IDBFactory } from "fake-indexeddb";
import { afterEach, expect, it, vi } from "vitest";
import { saveExam, listExams } from "../src/exam/storage";
import { sampleExam } from "./fixtures/exam";
afterEach(() => vi.unstubAllGlobals());
it("persists the teacher-reviewed draft and edits without changing other exams", async () => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  const a = sampleExam(5),
    b = sampleExam(8);
  await saveExam(a);
  await saveExam(b);
  a.answer!.questions[0].prompt = "Câu hỏi đã sửa bởi giáo viên";
  a.reviewed = false;
  await saveExam(a);
  const saved = await listExams();
  expect(saved).toHaveLength(2);
  expect(saved.find((d) => d.id === a.id)?.answer?.questions[0].prompt).toBe(
    "Câu hỏi đã sửa bởi giáo viên",
  );
  expect(saved.find((d) => d.id === a.id)?.reviewed).toBe(false);
  expect(saved.find((d) => d.id === b.id)?.reviewed).toBe(true);
});
it("rejects corrupt question data rather than storing a reviewed invalid exam", async () => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  const d = sampleExam();
  d.answer!.questions[0].answer = "E";
  await expect(saveExam(d)).rejects.toThrow("AI_EXAM_MISMATCH");
  expect(await listExams()).toEqual([]);
});
