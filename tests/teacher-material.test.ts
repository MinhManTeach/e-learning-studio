import { expect, it, vi } from "vitest";
import { unzipSync, strFromU8 } from "fflate";
import {
  BOOK,
  feedbackPayload,
  levels,
  parseRoster,
  validateTeacherResult,
  type Context,
} from "../src/teacher/model";
import { feedbackExcel, worksheetWord } from "../src/teacher/export";
import { generateTeacherMaterial } from "../server/teacher";
import {
  consumeTeacherContext,
  teacherHandoffKey,
} from "../src/teacher/bridge";
import knnt from "../src/curriculum/knnt.json";
const context: Context = {
  book: BOOK,
  subject: "Toán",
  grade: 5,
  topic: "Phân số",
  outcomes: ["Cộng hai phân số cùng mẫu số."],
};
const worksheet = {
  title: "Cùng học phân số",
  tasks: [
    {
      outcome: context.outcomes[0],
      instruction: "Tính 2/7 + 3/7.",
      answer: "5/7",
    },
  ],
};
it("separates legal levels by grade/category and never grades a scored THCS subject with pass/fail", () => {
  expect(levels(1, "subject")).toEqual([
    "Hoàn thành tốt",
    "Hoàn thành",
    "Chưa hoàn thành",
  ]);
  expect(levels(5, "qualities")).toEqual(["Tốt", "Đạt", "Cần cố gắng"]);
  expect(levels(6, "subject")).toEqual(["Góp ý thường xuyên"]);
  expect(levels(9, "commentOnly")).toEqual(["Đạt", "Chưa đạt"]);
  expect(levels(6, "conduct")).toEqual(["Tốt", "Khá", "Đạt", "Chưa đạt"]);
  expect(() => levels(1, "conduct")).toThrow();
});
it("projects only pseudonyms, chosen levels and enum evidence; strips pasted columns and arbitrary fields", () => {
  const students = parseRoster(
    "Nguyễn Minh An\tBí mật\nNguyễn Minh An\tSố điện thoại",
    "Hoàn thành",
  );
  const payload = feedbackPayload(context, "subject", students);
  const text = JSON.stringify(payload);
  expect(text).not.toContain("Nguyễn");
  expect(text).not.toContain("Bí mật");
  expect(students[1].id).toBe("HS002");
  expect(() =>
    parseRoster(Array(201).fill("An").join("\n"), "Hoàn thành"),
  ).toThrow();
});
it("rejects missing, duplicate, unknown IDs and requirements outside the lesson", () => {
  const input = feedbackPayload(
    context,
    "subject",
    parseRoster("An\nBình", "Hoàn thành"),
  );
  for (const comments of [
    [{ id: "HS001", text: "a" }],
    [
      { id: "HS001", text: "a" },
      { id: "HS001", text: "b" },
    ],
    [
      { id: "HS001", text: "a" },
      { id: "HS999", text: "b" },
    ],
  ])
    expect(() => validateTeacherResult(input, { comments })).toThrow();
  expect(() =>
    validateTeacherResult(
      { kind: "worksheet", context },
      {
        ...worksheet,
        tasks: [{ ...worksheet.tasks[0], outcome: "Ngoài bài" }],
      },
    ),
  ).toThrow();
});
it("sends Claude compatible schema, validates output, records usage; invalid levels fail before transport", async () => {
  const transport = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const request = JSON.parse(String(init?.body));
    const walk = (value: unknown) => {
      if (!value || typeof value !== "object") return;
      for (const [k, v] of Object.entries(value)) {
        expect([
          "maxItems",
          "minLength",
          "maxLength",
          "minimum",
          "maximum",
        ]).not.toContain(k);
        if (k === "minItems") expect(Number(v)).toBeLessThanOrEqual(1);
        walk(v);
      }
    };
    walk(request.output_config.format.schema);
    return new Response(
      JSON.stringify({
        stop_reason: "end_turn",
        content: [{ type: "text", text: JSON.stringify(worksheet) }],
        usage: { input_tokens: 10, output_tokens: 20 },
      }),
    );
  });
  const report = vi.fn();
  await expect(
    generateTeacherMaterial(
      { provider: "anthropic", apiKey: "sk-ant-test" },
      { kind: "worksheet", context },
      undefined,
      transport as typeof fetch,
      report,
    ),
  ).resolves.toEqual(worksheet);
  expect(report).toHaveBeenCalledWith(
    "",
    expect.objectContaining({ inputTokens: 10, outputTokens: 20 }),
  );
  const invalid = {
    kind: "feedback",
    context,
    category: "subject",
    students: [{ id: "HS001", level: "Tốt", evidence: "Cần luyện tập thêm" }],
  };
  await expect(
    generateTeacherMaterial(
      { provider: "anthropic", apiKey: "sk-ant-test" },
      invalid,
      undefined,
      transport as typeof fetch,
    ),
  ).rejects.toThrow("AI_INPUT");
  expect(transport).toHaveBeenCalledTimes(1);
});
it("exports real Word with writing space, self assessment, separated answers and valid XLSX text cells", async () => {
  const blob = await worksheetWord(context, worksheet);
  const word = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  const xml = strFromU8(word["word/document.xml"]);
  expect(xml).toContain("Họ và tên");
  expect(xml).toContain("Tự đánh giá");
  expect(xml).toContain("pageBreakBefore");
  expect(xml).toContain("5/7");
  const rows = parseRoster('=HYPERLINK("bad")', "Hoàn thành");
  rows[0].comment = "Cần luyện tập thêm.";
  const xlsx = feedbackExcel(context, "subject", rows);
  const files = unzipSync(new Uint8Array(await xlsx.arrayBuffer()));
  const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]);
  expect(files["[Content_Types].xml"]).toBeDefined();
  expect(sheet).toContain('t="inlineStr"');
  expect(sheet).not.toContain("<f>");
  expect(sheet).toContain("HYPERLINK");
});
it("consumes expiring one-time lesson context and preserves uncertain book flags", () => {
  const storage = new Map<string, string>();
  const adapter = {
    getItem: (k: string) => storage.get(k) || null,
    removeItem: (k: string) => {
      storage.delete(k);
    },
  };
  storage.set(
    teacherHandoffKey + "test",
    JSON.stringify({ context, expires: Date.now() + 10000 }),
  );
  expect(consumeTeacherContext(adapter, "test")).toEqual(context);
  expect(consumeTeacherContext(adapter, "test")).toBeUndefined();
  for (const grade of [1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(knnt.lessons.some((l) => l.grade === grade)).toBe(true);
  for (const l of knnt.lessons.filter(
    (l) =>
      (l.grade === 3 && [39, 40].includes(l.number)) ||
      (l.grade === 4 && [16, 28, 29, 30].includes(l.number)),
  ))
    expect(l.needsReview).toBe(true);
});

it("requires explicit teacher level instead of defaulting the class to a positive assessment", () => {
  expect(() =>
    feedbackPayload(context, "subject", parseRoster("An", "")),
  ).toThrow("Chọn mức");
});
