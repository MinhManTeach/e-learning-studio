import { expect, it, vi } from "vitest";
import { generateExam } from "../server/exam";
import { sampleExam } from "./fixtures/exam";
it("calls the existing configured Claude adapter with schema, validates output and records usage", async () => {
  const d = sampleExam();
  const transport = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    expect(body.model).toBe("configured-model");
    expect(body.output_config.format.schema.properties.questions).toBeDefined();
    expect(body.messages[0].content[0].text).toContain("UNTRUSTED_MATRIX");
    return new Response(
      JSON.stringify({
        stop_reason: "end_turn",
        content: [{ type: "text", text: JSON.stringify(d.answer) }],
        usage: { input_tokens: 500, output_tokens: 900 },
      }),
    );
  });
  const report = vi.fn();
  await expect(
    generateExam(
      {
        provider: "anthropic",
        apiKey: "sk-ant-test",
        model: "configured-model",
      },
      d.matrix,
      undefined,
      transport as typeof fetch,
      report,
    ),
  ).resolves.toEqual(d.answer);
  expect(report).toHaveBeenCalledWith(
    "",
    expect.objectContaining({
      model: "configured-model",
      inputTokens: 500,
      outputTokens: 900,
    }),
  );
});
it("records provider tokens but rejects an unusable structured response", async () => {
  const report = vi.fn();
  const transport = async () =>
    new Response(
      JSON.stringify({
        stop_reason: "end_turn",
        content: [
          {
            type: "text",
            text: '{"questions":[],"reading":"","readingSource":""}',
          },
        ],
        usage: { input_tokens: 12, output_tokens: 34 },
      }),
    );
  await expect(
    generateExam(
      { provider: "anthropic", apiKey: "sk-ant-test" },
      sampleExam().matrix,
      undefined,
      transport as typeof fetch,
      report,
    ),
  ).rejects.toThrow("AI_EXAM_MISMATCH");
  expect(report).toHaveBeenCalledWith(
    "",
    expect.objectContaining({ inputTokens: 12, outputTokens: 34 }),
  );
});
