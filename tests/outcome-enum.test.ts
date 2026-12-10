import { expect, it, vi } from "vitest";
import { z } from "zod";
import { examAnswerSchema, validateAnswer } from "../src/exam/model";
import {
  worksheetOutputSchema,
  validateTeacherResult,
  BOOK,
} from "../src/teacher/model";
import { generateExam, wireSchema } from "../server/exam";
import { generateTeacherMaterial } from "../server/teacher";
import { sampleExam } from "./fixtures/exam";
import { verbatimOutcomes } from "../src/curriculum/verbatim";
it("moves all 22 topic prefixes into the strand, leaving quotation text untouched after the colon", () => {
  const prefixes = [
    "Thiên nhiên",
    "Dân cư, hoạt động sản xuất và một số nét văn hoá",
    "Cố đô Huế",
    "Phố cổ Hội An",
    "Lễ hội Cồng Chiêng Tây Nguyên",
  ];
  for (let n = 484; n <= 505; n++) {
    const row = verbatimOutcomes.find((o) => o.id === `YCCD-${n}`)!;
    expect(prefixes.some((p) => row.yccd_nguyen_van.startsWith(p + ":"))).toBe(
      false,
    );
    expect(
      prefixes.some(
        (p) => row.mach_noi_dung === `Bắc Trung Bộ và Nam Trung Bộ · ${p}`,
      ),
    ).toBe(true);
  }
  expect(
    verbatimOutcomes.find((o) => o.id === "YCCD-496")?.yccd_nguyen_van,
  ).toBe("Xác định được vị trí địa lí của cố đô Huế trên bản đồ hoặc lược đồ.");
});
it("uses exact enums for selected outcomes, including punctuation, while empty lists keep free text", () => {
  const selected = ["Giải thích x^2.", "Nêu ví dụ: A/B."];
  const schema = wireSchema(z.toJSONSchema(examAnswerSchema(selected))) as any;
  expect(schema.properties.questions.items.properties.requirement.enum).toEqual(
    selected,
  );
  const sheet = wireSchema(
    z.toJSONSchema(worksheetOutputSchema(selected)),
  ) as any;
  expect(sheet.properties.tasks.items.properties.outcome.enum).toEqual(
    selected,
  );
  for (const outcomes of [undefined, []]) {
    const old = wireSchema(z.toJSONSchema(examAnswerSchema(outcomes))) as any;
    expect(
      old.properties.questions.items.properties.requirement.enum,
    ).toBeUndefined();
  }
  expect(
    (wireSchema(z.toJSONSchema(worksheetOutputSchema([]))) as any).properties
      .tasks.items.properties.outcome.enum,
  ).toBeUndefined();
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    for (const [k, v] of Object.entries(node)) {
      expect([
        "maxItems",
        "minLength",
        "maxLength",
        "minimum",
        "maximum",
      ]).not.toContain(k);
      if (k === "minItems") expect(Number(v)).toBeLessThanOrEqual(1);
      visit(v);
    }
  };
  visit(schema);
  visit(sheet);
});
it("rejects unselected requirements and preserves exact selected text during math notation cleanup", () => {
  const d = sampleExam(),
    selected = "Giải thích x^2.";
  d.matrix.curriculumOutcomes = [selected];
  expect(() => validateAnswer(d.matrix, d.answer)).toThrow(
    "AI_OUTCOME_MISMATCH",
  );
  const exact = {
    ...d.answer!,
    questions: d.answer!.questions.map((q) => ({
      ...q,
      requirement: selected,
    })),
  };
  expect(validateAnswer(d.matrix, exact).questions[0].requirement).toBe(
    selected,
  );
  d.matrix.curriculumOutcomes = [];
  expect(() => validateAnswer(d.matrix, d.answer)).not.toThrow();
  const body = {
    kind: "worksheet",
    context: {
      book: BOOK,
      subject: "Toán",
      grade: 5,
      topic: "Bài mẫu",
      outcomes: [selected],
    },
  };
  expect(() =>
    validateTeacherResult(body, {
      title: "Phiếu",
      tasks: [
        {
          outcome: "Yêu cầu ngoài danh sách",
          instruction: "Nhiệm vụ",
          answer: "Đáp án",
        },
      ],
    }),
  ).toThrow("AI_OUTCOME_MISMATCH");
});
it.each(["anthropic", "gemini"])(
  "binds both provider request schemas and rejects out-of-list output for %s",
  async (provider) => {
    const selected = ["Giải thích x^2."],
      d = sampleExam();
    d.matrix.curriculumOutcomes = selected;
    let invalid = false;
    const transport = vi.fn(async (_url: unknown, init?: RequestInit) => {
      const wire = JSON.parse(String(init?.body));
      const schema =
        provider === "anthropic"
          ? wire.output_config.format.schema
          : wire.generationConfig.responseJsonSchema;
      const worksheet = !!schema.properties.tasks;
      expect(
        worksheet
          ? schema.properties.tasks.items.properties.outcome.enum
          : schema.properties.questions.items.properties.requirement.enum,
      ).toEqual(selected);
      const value = worksheet
        ? {
            title: "Phiếu",
            tasks: [
              {
                outcome: invalid ? "Sai" : selected[0],
                instruction: "Nhiệm vụ",
                answer: "Đáp án",
              },
            ],
          }
        : {
            ...d.answer!,
            questions: d.answer!.questions.map((q) => ({
              ...q,
              requirement: invalid ? "Sai" : selected[0],
            })),
          };
      return new Response(
        JSON.stringify(
          provider === "anthropic"
            ? {
                stop_reason: "end_turn",
                content: [{ type: "text", text: JSON.stringify(value) }],
                usage: { input_tokens: 1, output_tokens: 1 },
              }
            : {
                candidates: [
                  {
                    finishReason: "STOP",
                    content: { parts: [{ text: JSON.stringify(value) }] },
                  },
                ],
                usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1 },
              },
        ),
      );
    });
    const config = {
      provider,
      apiKey: provider === "anthropic" ? "sk-ant-test" : "test-gemini-key",
    };
    const body = {
      kind: "worksheet",
      context: {
        book: BOOK,
        subject: "Toán",
        grade: 5,
        topic: "Bài mẫu",
        outcomes: selected,
      },
    };
    await generateExam(config, d.matrix, undefined, transport as typeof fetch);
    await generateTeacherMaterial(
      config,
      body,
      undefined,
      transport as typeof fetch,
    );
    invalid = true;
    await expect(
      generateExam(config, d.matrix, undefined, transport as typeof fetch),
    ).rejects.toThrow("AI_OUTCOME_MISMATCH");
    await expect(
      generateTeacherMaterial(
        config,
        body,
        undefined,
        transport as typeof fetch,
      ),
    ).rejects.toThrow("AI_OUTCOME_MISMATCH");
    expect(transport).toHaveBeenCalledTimes(4);
  },
);
