import { expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { verbatimOutcomes } from "../src/curriculum/verbatim";
import books from "../src/curriculum/primaryBooks.json";
import { preset } from "../src/exam/model";
import { generateExam } from "../server/exam";
import { generateTeacherMaterial } from "../server/teacher";
import { historyRegionRule } from "../src/curriculum/regions";
import { BOOK } from "../src/teacher/model";
const refs = (...numbers: number[]) => numbers.map((n) => `YCCD-${n}`);
it("replaces the old region requirements everywhere in the current runtime data and source CSVs", () => {
  expect(verbatimOutcomes).toHaveLength(477);
  expect(
    verbatimOutcomes.filter(
      (o) => o.subject === "Lịch sử và Địa lí" && o.lop === 4,
    ),
  ).toHaveLength(79);
  expect(
    verbatimOutcomes.filter(
      (o) => o.subject === "Lịch sử và Địa lí" && o.lop === 5,
    ),
  ).toHaveLength(74);
  const serialized =
    JSON.stringify({ verbatimOutcomes, books }) +
    readFileSync(
      new URL(
        "../src/curriculum/sources/yccd-nguyen-van-lop-4-5.csv",
        import.meta.url,
      ),
      "utf8",
    ) +
    readFileSync(
      new URL(
        "../src/curriculum/sources/book-outcome-mapping.csv",
        import.meta.url,
      ),
      "utf8",
    );
  for (let n = 257; n <= 284; n++)
    expect(serialized).not.toContain(`YCCD-${n}`);
  for (let n = 484; n <= 505; n++)
    expect(
      verbatimOutcomes.find((o) => o.id === `YCCD-${n}`)?.mach_noi_dung,
    ).toBe("Bắc Trung Bộ và Nam Trung Bộ");
  expect(
    verbatimOutcomes.find((o) => o.id === "YCCD-226")?.yccd_nguyen_van,
  ).toBe(
    "Kể được tên một số dân tộc sinh sống ở vùng trung du và miền núi phía Bắc.",
  );
  // Full verbatim CSV comparison, including these amended IDs, is also enforced by verbatim-outcomes.test.ts.
  expect(
    verbatimOutcomes.find((o) => o.id === "YCCD-484")?.yccd_nguyen_van,
  ).toBe(
    "Thiên nhiên: Xác định được trên bản đồ hoặc lược đồ vị trí địa lí, một số địa danh tiêu biểu (ví dụ: dãy núi Trường Sơn, dãy núi Bạch Mã, đèo Hải Vân, vườn quốc gia Phong Nha – Kẻ Bàng, một số cao nguyên,...) của vùng Bắc Trung Bộ và Nam Trung Bộ.",
  );
});
it("maps every old-titled lesson from 15 to 23 to the required amended strand, without Nam Bộ spillover", () => {
  const range = (a: number, b: number) =>
    Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const wanted: Record<number, number[]> = {
    15: range(484, 490),
    16: [491, 492],
    17: [493, 494, 495],
    18: range(496, 499),
    19: [500, 501, 502],
    20: range(484, 490),
    21: [491, 492],
    22: [491, 494, 495],
    23: [503, 504, 505],
  };
  for (const [number, ids] of Object.entries(wanted)) {
    const book = books.find(
      (b) =>
        b.subject === "Lịch sử và Địa lí" &&
        b.grade === 4 &&
        b.label === `Bài ${number}`,
    )!;
    expect(book.outcomeIds).toEqual(refs(...ids));
  }
  expect(
    books.find(
      (b) =>
        b.subject === "Lịch sử và Địa lí" &&
        b.grade === 4 &&
        b.label === "Bài 20",
    )?.title,
  ).toBe("Thiên nhiên vùng Tây Nguyên");
  expect(
    books.find(
      (b) =>
        b.subject === "Lịch sử và Địa lí" &&
        b.grade === 4 &&
        b.label === "Bài 15",
    )?.title,
  ).toBe("Thiên nhiên vùng Duyên hải miền Trung");
});
it("sends the amended regional naming rule in both real provider request shapes", async () => {
  const subject = "Lịch sử và Địa lí",
    matrix = preset(4, subject),
    outcome = verbatimOutcomes.find(
      (o) => o.id === "YCCD-484",
    )!.yccd_nguyen_van;
  const rule = historyRegionRule(subject, 4);
  expect(rule).toContain("trung du và miền núi phía Bắc");
  expect(rule).toContain("Bắc Trung Bộ và Nam Trung Bộ");
  expect(rule).toContain(
    "Không dùng “miền núi Bắc Bộ” hay “Duyên hải miền Trung”",
  );
  const transport = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const wire = JSON.parse(String(init?.body));
    expect(wire.system).toContain(rule);
    const data = JSON.parse(wire.messages[0].content[0].text);
    let value: unknown;
    if (data.UNTRUSTED_MATRIX) {
      let id = 0;
      value = {
        questions: matrix.cells.flatMap((c) =>
          Array.from({ length: c.count }, () => ({
            id: ++id,
            cellId: c.id,
            kind: c.kind,
            level: c.level,
            points: c.points / c.count,
            requirement: outcome,
            prompt: "Nêu đặc điểm vùng Bắc Trung Bộ và Nam Trung Bộ.",
            options: c.kind === "choice" ? ["a", "b", "c", "d"] : [],
            answer: c.kind === "choice" ? "A" : "Đáp án minh họa",
            rubric: "Giáo viên kiểm tra",
          })),
        ),
        reading: "",
        readingSource: "",
      };
    } else
      value = {
        title: "Phiếu minh họa",
        tasks: [
          {
            outcome,
            instruction: "Tìm vùng Bắc Trung Bộ và Nam Trung Bộ trên bản đồ.",
            answer: "Giáo viên kiểm tra",
          },
        ],
      };
    return new Response(
      JSON.stringify({
        stop_reason: "end_turn",
        content: [{ type: "text", text: JSON.stringify(value) }],
        usage: { input_tokens: 1, output_tokens: 1 },
      }),
    );
  });
  const config = { provider: "anthropic", apiKey: "sk-ant-test" };
  await generateExam(config, matrix, undefined, transport as typeof fetch);
  await generateTeacherMaterial(
    config,
    {
      kind: "worksheet",
      context: {
        book: BOOK,
        subject,
        grade: 4,
        topic: "Bài theo tên SGK cũ",
        outcomes: [outcome],
      },
    },
    undefined,
    transport as typeof fetch,
  );
  expect(transport).toHaveBeenCalledTimes(2);
  expect(historyRegionRule("Khoa học", 4)).toBe("");
  expect(historyRegionRule(subject, 8)).toBe("");
});
