import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { verbatimOutcomes, outcomeSelection } from "../src/curriculum/verbatim";
import books from "../src/curriculum/primaryBooks.json";
import { preset } from "../src/exam/model";
import { generateExam } from "../server/exam";
import { generateTeacherMaterial } from "../server/teacher";
import { BOOK } from "../src/teacher/model";
// RFC4180 parsing for source comparison, including quotes, commas and newlines.
function csv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === "," || c === "\n")) {
      row.push(cell.replace(/\r$/, ""));
      cell = "";
      if (c === "\n") {
        rows.push(row);
        row = [];
      }
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const [keys, ...values] = rows;
  return values.map((r) =>
    Object.fromEntries(keys.map((k, i) => [k, r[i] || ""])),
  );
}
const source = csv(
  readFileSync(
    new URL(
      "../src/curriculum/sources/yccd-nguyen-van-lop-4-5.csv",
      import.meta.url,
    ),
    "utf8",
  ),
);
it("keeps all 477 source rows and exact quotation/provenance bytes, with the expected per-subject counts", () => {
  expect(verbatimOutcomes).toHaveLength(477);
  expect(source).toHaveLength(477);
  const expected: Record<string, number[]> = {
    "Khoa học": [77, 54],
    "Lịch sử và Địa lí": [79, 74],
    "Tiếng Việt": [46, 36],
    "Tin học và Công nghệ (Tin học)": [29, 19],
    "Tin học và Công nghệ (Công nghệ)": [12, 25],
    "Ngoại ngữ 1 (Tiếng Anh)": [13, 13],
  };
  for (const [mon, counts] of Object.entries(expected))
    for (const [i, lop] of [4, 5].entries())
      expect(
        verbatimOutcomes.filter((o) => o.mon === mon && o.lop === lop),
      ).toHaveLength(counts[i]);
  for (const row of source) {
    const loaded = verbatimOutcomes.find((o) => o.id === row.id)!;
    expect(loaded).toBeDefined();
    for (const key of [
      "mon",
      "mach_noi_dung",
      "yccd_nguyen_van",
      "file_nguon",
      "link",
      "nhan",
      "sua_doi",
    ] as const)
      expect(loaded[key]).toBe(row[key]);
    expect(loaded.trang).toBe(Number(row.trang));
  }
});
it("maps scientific/technology lessons by ID and falls back to the class list for review/unmapped lessons", () => {
  const b = books.find(
    (b) => b.subject === "Khoa học" && b.grade === 4 && b.label === "Bài 1",
  )!;
  const selection = outcomeSelection("Khoa học", 4, `${b.label}: ${b.title}`);
  expect(selection.mapped).toBe(true);
  expect(selection.groups.flatMap(([, rows]) => rows).map((o) => o.id)).toEqual(
    verbatimOutcomes
      .filter((o) => b.outcomeIds.includes(o.id))
      .map((o) => o.id),
  );
  expect(
    outcomeSelection("Khoa học", 4, "Bài không có ánh xạ").groups.flatMap(
      ([, r]) => r,
    ),
  ).toHaveLength(77);
  expect(
    outcomeSelection(
      "Khoa học",
      4,
      `${b.label}: ${b.title}`,
      true,
    ).groups.flatMap(([, r]) => r),
  ).toHaveLength(77);
  for (const book of books) {
    for (const id of book.outcomeIds) {
      const row = verbatimOutcomes.find((o) => o.id === id)!;
      expect(row.subject).toBe(book.subject);
      expect(row.lop).toBe(book.grade);
      expect(row.part).toBe(book.part);
    }
    if (/ôn tập/i.test(book.title)) expect(book.outcomeIds).toEqual([]);
  }
});
it("groups Vietnamese and English by class strands; keeps technology parts explicit", () => {
  expect(
    outcomeSelection("Tiếng Việt", 4, "Bài 1: Điều kì diệu").groups.flatMap(
      ([, r]) => r,
    ),
  ).toHaveLength(46);
  expect(outcomeSelection("Tiếng Việt", 4, "Bài 1: Điều kì diệu").mapped).toBe(
    false,
  );
  expect(outcomeSelection("Ngoại ngữ 1", 5, "Unit 1").groups).toHaveLength(4);
  expect(
    outcomeSelection("Tin học và Công nghệ", 4, "").groups.every(
      ([name]) =>
        name.startsWith("Tin học ·") || name.startsWith("Công nghệ ·"),
    ),
  ).toBe(true);
});
it("shows data-driven TT17 amendments without a pending-review warning", () => {
  expect(verbatimOutcomes.some((o) => o.needsReview)).toBe(false);
  expect(verbatimOutcomes.filter((o) => o.sua_doi)).toHaveLength(36);
  expect(
    verbatimOutcomes
      .filter((o) => o.sua_doi)
      .every(
        (o) =>
          o.subject === "Lịch sử và Địa lí" && o.sua_doi.includes("TT17/2025"),
      ),
  ).toBe(true);
});

it("sends the exact selected requirement in both exam and worksheet provider requests", async () => {
  const chosen = verbatimOutcomes.find((o) => o.id === "YCCD-087")!;
  const matrix = {
    ...preset(4, "Khoa học"),
    curriculumOutcomes: [chosen.yccd_nguyen_van],
  };
  const examTransport = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const wire = JSON.parse(String(init?.body));
    const input = JSON.parse(wire.messages[0].content[0].text).UNTRUSTED_MATRIX;
    expect(input.curriculumOutcomes).toEqual([chosen.yccd_nguyen_van]);
    let id = 0;
    const questions = matrix.cells.flatMap((c) =>
      Array.from({ length: c.count }, () => ({
        id: ++id,
        cellId: c.id,
        kind: c.kind,
        level: c.level,
        points: c.points / c.count,
        requirement: chosen.yccd_nguyen_van,
        prompt: "Nhiệm vụ minh họa",
        options: c.kind === "choice" ? ["a", "b", "c", "d"] : [],
        answer: c.kind === "choice" ? "A" : "Đáp án minh họa",
        rubric: "Giáo viên kiểm tra",
      })),
    );
    return response({ questions, reading: "", readingSource: "" });
  });
  const config = { provider: "anthropic", apiKey: "sk-ant-test" };
  await generateExam(config, matrix, undefined, examTransport as typeof fetch);
  const body = {
    kind: "worksheet",
    context: {
      subject: "Khoa học",
      grade: 4,
      book: BOOK,
      topic: "Bài 1",
      outcomes: [chosen.yccd_nguyen_van],
    },
  };
  const worksheetTransport = vi.fn(
    async (_url: unknown, init?: RequestInit) => {
      const wire = JSON.parse(String(init?.body));
      const input = JSON.parse(
        wire.messages[0].content[0].text,
      ).UNTRUSTED_INPUT;
      expect(input.context.outcomes).toEqual([chosen.yccd_nguyen_van]);
      return response({
        title: "Phiếu mẫu",
        tasks: [
          {
            outcome: chosen.yccd_nguyen_van,
            instruction: "Nhiệm vụ mẫu",
            answer: "Đáp án mẫu",
          },
        ],
      });
    },
  );
  await generateTeacherMaterial(
    config,
    body,
    undefined,
    worksheetTransport as typeof fetch,
  );
  expect(examTransport).toHaveBeenCalledOnce();
  expect(worksheetTransport).toHaveBeenCalledOnce();
});
function response(value: unknown) {
  return new Response(
    JSON.stringify({
      stop_reason: "end_turn",
      content: [{ type: "text", text: JSON.stringify(value) }],
      usage: { input_tokens: 1, output_tokens: 1 },
    }),
  );
}
