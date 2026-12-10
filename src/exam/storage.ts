import {
  matrixSchema,
  matrixErrors,
  validateAnswer,
  type ExamDraft,
} from "./model";
function valid(value: unknown): ExamDraft {
  if (!value || typeof value !== "object")
    throw new Error("Không đọc được đề lưu.");
  const d = value as ExamDraft;
  if (
    typeof d.id !== "string" ||
    typeof d.updatedAt !== "string" ||
    typeof d.reviewed !== "boolean"
  )
    throw new Error("Không đọc được đề lưu.");
  const matrix = matrixSchema.parse(d.matrix);
  // Unfinished matrices can be saved, but generated answers must always match.
  const answer = d.answer ? validateAnswer(matrix, d.answer) : undefined;
  return {
    ...d,
    matrix,
    answer,
    reviewed: !!answer && d.reviewed && !matrixErrors(matrix).length,
  };
}
async function db() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open("lopso-exams", 1);
    r.onupgradeneeded = () =>
      r.result.createObjectStore("drafts", { keyPath: "id" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
export async function saveExam(draft: ExamDraft) {
  const data = valid(draft),
    d = await db();
  try {
    await new Promise<void>((resolve, reject) => {
      const t = d.transaction("drafts", "readwrite");
      t.objectStore("drafts").put(data);
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  } finally {
    d.close();
  }
}
export async function listExams(): Promise<ExamDraft[]> {
  const d = await db();
  try {
    return await new Promise((resolve, reject) => {
      const r = d.transaction("drafts").objectStore("drafts").getAll();
      r.onsuccess = () => {
        const out: ExamDraft[] = [];
        for (const v of r.result)
          try {
            out.push(valid(v));
          } catch {
            /* skip corrupt entries */
          }
        resolve(out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      };
      r.onerror = () => reject(r.error);
    });
  } finally {
    d.close();
  }
}
