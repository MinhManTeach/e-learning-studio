import { expect, it } from "vitest";
import { XMLParser } from "fast-xml-parser";
import { unzipSync, strFromU8 } from "fflate";
import { formatPoints, formatPointText, parsePoints } from "../src/exam/format";
import { matrixRows } from "../src/exam/model";
import { examWord } from "../src/exam/word";
import { sampleExam } from "./fixtures/exam";
it("formats Vietnamese decimal scores without grouping or unnecessary zeroes", () => {
  for (const [n, s] of [
    [0, "0"],
    [0.25, "0,25"],
    [1.5, "1,5"],
    [10, "10"],
    [0.1 + 0.2, "0,3"],
    [1 / 3, "0,3333"],
  ] as const)
    expect(formatPoints(n)).toBe(s);
  expect(formatPoints(NaN)).toBe("");
  expect(parsePoints("0,25")).toBe(0.25);
  expect(parsePoints("1.5")).toBe(1.5);
  expect(parsePoints("0,")).toBe(0);
  expect(parsePoints("1,2,3")).toBeNaN();
});
it("normalizes scores in prose without rewriting ordinary mathematical numbers", () => {
  expect(formatPointText("x = 1.5; đúng: 0.25 điểm, thêm 0.5đ.")).toBe(
    "x = 1.5; đúng: 0,25 điểm, thêm 0,5đ.",
  );
});
it("uses comma scores in matrix rows and in each exported Word part", async () => {
  const d = sampleExam(8);
  for (const part of ["exam", "specification", "answers"] as const) {
    const xml = strFromU8(
      unzipSync(await examWord(d, part))["word/document.xml"],
    );
    expect(xml).toContain("0,25 điểm");
    expect(xml).not.toMatch(/\d\.\d+ điểm/);
  }
  const p = sampleExam(5);
  p.answer = undefined;
  p.reviewed = false;
  p.matrix.cells[0].points = 3.5;
  p.matrix.cells[1].points = 4.5;
  expect(matrixRows(p.matrix).flat().join()).toContain("3,5 điểm");
  const xml = strFromU8(
    unzipSync(await examWord(p, "matrix"))["word/document.xml"],
  );
  expect(xml).toContain("3,5 điểm");
  expect(xml).not.toContain("3.5 điểm");
});
it("bolds only the question label, with a separate explicitly regular prompt run", async () => {
  const d = sampleExam(8);
  const xml = strFromU8(
    unzipSync(await examWord(d, "exam"))["word/document.xml"],
  );
  const doc = new XMLParser({ ignoreAttributes: false }).parse(xml);
  const array = (v: any) => (Array.isArray(v) ? v : [v]);
  const text = (run: any) => run?.["w:t"]?.["#text"] ?? run?.["w:t"];
  const p = array(doc["w:document"]["w:body"]["w:p"]).find((p: any) =>
    array(p["w:r"]).some((r) => String(text(r)).startsWith("Câu 1.")),
  );
  const runs = array(p["w:r"]);
  expect(text(runs[0])).toContain("Câu 1. (0,25 điểm)");
  expect(runs[0]["w:rPr"]["w:b"]).toBeDefined();
  expect(text(runs[1])).toBe(d.answer!.questions[0].prompt);
  expect(runs[1]["w:rPr"]["w:b"]["@_w:val"]).toBe("false");
});
