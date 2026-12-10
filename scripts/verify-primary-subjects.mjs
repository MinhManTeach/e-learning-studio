// Local application checks only; no external sites or real AI calls.
import { createServer } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright-core"
);
const out = process.cwd() + "/docs/primary-subjects";
await mkdir(out, { recursive: true });
const server = await createServer({
  server: { host: "127.0.0.1", port: 5197, strictPort: true },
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
  await page.goto("http://127.0.0.1:5197/#soan-de");
  const subject = page.getByLabel("Môn học", { exact: true }),
    grade = page.getByLabel("Lớp", { exact: true }),
    term = page.getByLabel("Kỳ kiểm tra", { exact: true });
  await subject.waitFor();
  assert.equal(await subject.locator("option").count(), 6);
  await subject.selectOption("Tiếng Việt");
  await subject.focus();
  await page.screenshot({
    path: out + "/subject-selection-grade5.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Lập ma trận · không tốn lượt", exact: true })
    .click();
  await page
    .getByRole("table", { name: "Ma trận theo chủ đề và mức độ" })
    .waitFor();
  assert(
    (
      await page
        .getByRole("table", { name: "Ma trận theo chủ đề và mức độ" })
        .innerText()
    ).includes("Đọc hiểu"),
  );
  assert(
    (
      await page
        .getByRole("table", { name: "Ma trận theo chủ đề và mức độ" })
        .innerText()
    ).includes("Viết"),
  );
  await page.screenshot({
    path: out + "/vietnamese-grade5-default-matrix.png",
    fullPage: true,
  });
  const dl = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Xuất ma trận Word", exact: true })
    .click();
  await (await dl).saveAs(out + "/ma-tran-tieng-viet-lop5.docx");
  // Use a clean page for selector-state changes.
  await page.reload();
  await grade.selectOption("3");
  assert.deepEqual(await subject.locator("option").allTextContents(), [
    "Toán",
    "Tiếng Việt",
    "Ngoại ngữ 1",
    "Tin học và Công nghệ",
  ]);
  assert.deepEqual(await term.locator("option").allTextContents(), [
    "Cuối học kỳ I",
    "Cuối năm học",
  ]);
  await grade.selectOption("4");
  await subject.selectOption("Khoa học");
  await term.selectOption("Giữa học kỳ I");
  assert.equal(await subject.inputValue(), "Toán");
  assert.deepEqual(await subject.locator("option").allTextContents(), [
    "Toán",
    "Tiếng Việt",
  ]);
  await page.setViewportSize({ width: 390, height: 844 });
  await subject.selectOption("Tiếng Việt");
  await page.screenshot({
    path: out + "/subject-selection-mobile.png",
    fullPage: true,
  });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  // Shared catalog in worksheet + feedback.
  await page.goto("http://127.0.0.1:5197/#phieu-hoc-tap");
  await grade.selectOption("4");
  await page.getByLabel("Môn học", { exact: true }).fill("Khoa học");
  const book = page.getByLabel("Bài Kết nối tri thức", { exact: true });
  assert((await book.locator("option").count()) > 1);
  await book.selectOption({ index: 1 });
  assert(
    (await page.getByLabel("Tên bài / chủ đề").inputValue()).includes("Bài 1:"),
  );
  assert.equal(
    await page.getByLabel("YCCĐ (mỗi dòng một yêu cầu)").inputValue(),
    "",
  );
  await page
    .getByRole("button", { name: "Nhận xét học sinh", exact: true })
    .click();
  await page.getByLabel(/Dán một cột họ tên/).fill("Học sinh minh họa");
  await page
    .getByRole("button", { name: "Tạo danh sách", exact: true })
    .click();
  assert.deepEqual(
    await page
      .getByLabel("Mức HS001", { exact: true })
      .locator("option")
      .allTextContents(),
    ["Chọn mức…", "Hoàn thành tốt", "Hoàn thành", "Chưa hoàn thành"],
  );
  assert.deepEqual(errors, []);
  await writeFile(
    out + "/ui-verification.json",
    JSON.stringify(
      {
        source: "local application, no AI calls",
        primaryGrade5Subjects: 6,
        grade3Subjects: 4,
        grade3Midterms: false,
        grade4MidtermSubjects: 2,
        vietnameseMatrixSections: ["Đọc hiểu", "Viết"],
        worksheetCatalog: true,
        feedbackLevels: true,
        mobileWidth: 390,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log(
    "PASS local UI: subject/grade/term filters; TV5 default matrix + Word; worksheet catalog; primary feedback levels; 390px; zero recorded JS errors. No AI called.",
  );
} finally {
  await browser.close();
  await server.close();
}
