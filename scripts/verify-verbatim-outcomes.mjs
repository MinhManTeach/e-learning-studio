// Local UI integration with fixture transports only. No external sites or paid AI.
import { createServer } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright-core"
);
const root = process.cwd(),
  out = root + "/docs/primary-subjects";
await mkdir(out, { recursive: true });
const rows = JSON.parse(
  await readFile(root + "/src/curriculum/verbatim-outcomes.json", "utf8"),
);
const chosen = rows.find((o) => o.id === "YCCD-087");
const server = await createServer({
  server: { host: "127.0.0.1", port: 5199, strictPort: true },
});
await server.listen();
const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.PLAYWRIGHT_EXECUTABLE || chromium.executablePath(),
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1000 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let worksheetInput, examInput;
  await page.route("**/api/lesson-ai/studio/teacher", async (route) => {
    worksheetInput = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        title: "Phiếu kiểm tra luồng YCCĐ",
        tasks: [
          {
            outcome: chosen.yccd_nguyen_van,
            instruction: "Nhiệm vụ minh họa do kiểm tra tạo",
            answer: "Giáo viên kiểm tra",
          },
        ],
      }),
    });
  });
  await page.route("**/api/lesson-ai/studio/exam", async (route) => {
    examInput = route.request().postDataJSON();
    let id = 0;
    const questions = examInput.cells.flatMap((c) =>
      Array.from({ length: c.count }, () => ({
        id: ++id,
        cellId: c.id,
        kind: c.kind,
        level: c.level,
        points: c.points / c.count,
        requirement: chosen.yccd_nguyen_van,
        prompt: "Câu hỏi kiểm tra luồng",
        options: c.kind === "choice" ? ["A1", "A2", "A3", "A4"] : [],
        answer: c.kind === "choice" ? "A" : "Đáp án mẫu",
        rubric: "Giáo viên kiểm tra",
      })),
    );
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ questions, reading: "", readingSource: "" }),
    });
  });
  await page.goto("http://127.0.0.1:5199/#phieu-hoc-tap");
  await page.getByLabel("Lớp", { exact: true }).selectOption("4");
  await page.getByLabel("Môn học", { exact: true }).fill("Khoa học");
  await page
    .getByLabel("Bài Kết nối tri thức", { exact: true })
    .selectOption({ index: 1 });
  await page.getByLabel(chosen.id, { exact: true }).check();
  assert.equal(
    await page.getByLabel("YCCĐ (mỗi dòng một yêu cầu)").inputValue(),
    chosen.yccd_nguyen_van,
  );
  assert.equal(
    await page.locator(".outcome-picker input[type=checkbox]").count(),
    6,
  );
  await page
    .locator(".outcome-picker")
    .screenshot({ path: out + "/khoa-hoc-4-outcome-picker.png" });
  await page.screenshot({
    path: out + "/khoa-hoc-4-selected-outcome.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "AI tạo phiếu học tập", exact: true })
    .click();
  await page.getByLabel("Tiêu đề phiếu").waitFor();
  assert.deepEqual(worksheetInput.context.outcomes, [chosen.yccd_nguyen_van]);
  await page.goto("http://127.0.0.1:5199/#soan-de");
  await page.getByLabel("Lớp", { exact: true }).selectOption("4");
  await page.getByLabel("Môn học", { exact: true }).selectOption("Khoa học");
  await page
    .getByLabel("Bài Kết nối tri thức", { exact: true })
    .selectOption({ index: 1 });
  await page.getByLabel(chosen.id, { exact: true }).check();
  await page
    .getByRole("button", { name: "Lập ma trận · không tốn lượt", exact: true })
    .click();
  await page
    .getByRole("button", { name: /AI soạn đặc tả, đề và đáp án/ })
    .click();
  await page
    .getByRole("heading", { name: "3. Rà soát từng câu", exact: true })
    .waitFor();
  assert.deepEqual(examInput.curriculumOutcomes, [chosen.yccd_nguyen_van]);
  assert.deepEqual(errors, []);
  await writeFile(
    out + "/verbatim-ui-verification.json",
    JSON.stringify(
      {
        sourceId: chosen.id,
        worksheetRequestExact: true,
        examRequestExact: true,
        paidAiCalled: false,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log(
    "PASS Khoa học 4 mapped selection; exact quote in worksheet + exam requests; no paid AI; zero recorded page errors.",
  );
} finally {
  await browser.close();
  await server.close();
}
