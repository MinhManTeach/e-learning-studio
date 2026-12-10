// Local application integration test only. All AI responses are fixtures; no external navigation.
import { createServer, loadEnv } from "vite";
import { writeFile, mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright-core"
);
const root = process.cwd();
const out = root + "/docs/teacher-materials";
await mkdir(out, { recursive: true });
const server = await createServer({
  server: { port: 5196, strictPort: true, host: "127.0.0.1" },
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
  const outcome =
    "Thực hiện được phép cộng, phép trừ hai phân số bằng cách lấy mẫu số chung là tích của hai mẫu số.";
  const context = {
    book: "Kết nối tri thức với cuộc sống",
    subject: "Toán",
    grade: 5,
    topic: "Bài 1: Ôn tập số tự nhiên",
    outcomes: [outcome],
  };
  // Specific fixture keeps content consistent with context; editable before export.
  context.topic = "Bài 6: Cộng, trừ hai phân số khác mẫu số";
  const worksheet = {
    title: "Cùng học phép cộng phân số",
    tasks: [
      {
        outcome,
        instruction:
          "Một nhóm dùng 1/3 tờ giấy màu, nhóm khác dùng 1/4 tờ. Hai nhóm dùng tất cả bao nhiêu phần tờ giấy màu? Trình bày cách quy đồng và tính.",
        answer: "1/3 + 1/4 = 4/12 + 3/12 = 7/12 (tờ giấy).",
      },
    ],
  };
  let captured;
  await page.route("**/api/lesson-ai/studio/teacher", async (route) => {
    captured = route.request().postDataJSON();
    const data =
      captured.kind === "worksheet"
        ? worksheet
        : {
            comments: captured.students.map((s) => ({
              id: s.id,
              text:
                s.evidence === "Cần luyện tập thêm"
                  ? "Em cần luyện thêm cách quy đồng mẫu số; hãy thử lại với hai phân số đơn giản."
                  : "Em có thể tiếp tục luyện phép cộng phân số và kiểm tra lại kết quả.",
            })),
          };
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(data),
    });
  });
  await page.goto("http://127.0.0.1:5196/#phieu-hoc-tap");

  await page.getByLabel("Lớp", { exact: true }).selectOption("5");
  await page.getByLabel("Bài Kết nối tri thức", {exact:true}).selectOption("knnt-5-1-6");
  assert.equal(await page.getByLabel("Tên bài / chủ đề").inputValue(),context.topic);
  await page.getByLabel("YCCĐ (mỗi dòng một yêu cầu)").fill(outcome);
  await page
    .getByRole("button", { name: "AI tạo phiếu học tập", exact: true })
    .click();
  await page.getByLabel("Tiêu đề phiếu").waitFor();
  await page
    .getByLabel("Nội dung", { exact: true })
    .fill(worksheet.tasks[0].instruction + " Vẽ sơ đồ để giải thích.");
  await page.screenshot({
    path: out + "/worksheet-desktop.png",
    fullPage: true,
  });
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất Word để in" }).click();
  await (await dl).saveAs(out + "/phieu-hoc-tap-mau.docx");
  await page
    .getByRole("button", { name: "Nhận xét học sinh", exact: true })
    .click();
  await page
    .getByLabel(/Dán một cột họ tên/)
    .fill("Nguyễn Minh An\nTrần Bảo Bình");
  await page
    .getByRole("button", { name: "Tạo danh sách", exact: true })
    .click();
  await page
    .getByLabel("Mức HS001", { exact: true })
    .selectOption("Hoàn thành");
  await page
    .getByLabel("Mức HS002", { exact: true })
    .selectOption("Chưa hoàn thành");
  await page
    .getByLabel("Minh chứng HS002", { exact: true })
    .selectOption("Cần luyện tập thêm");
  await page
    .getByRole("button", { name: "AI gợi ý nhận xét", exact: true })
    .click();
  await page
    .getByLabel("Nhận xét HS002", { exact: true })
    .filter({ visible: true })
    .waitFor();
  await page.waitForFunction(
    () =>
      document.querySelector('textarea[aria-label="Nhận xét HS002"]').value
        .length > 0,
  );
  assert(!JSON.stringify(captured).includes("Nguyễn"));
  assert(!JSON.stringify(captured).includes("Trần"));
  assert.equal(captured.students.length, 2);
  await page
    .getByLabel("Nhận xét HS001", { exact: true })
    .fill(
      "Em đã thực hiện phép cộng hai phân số theo hướng dẫn; hãy luyện thêm cách kiểm tra kết quả.",
    );
  await page.screenshot({
    path: out + "/feedback-desktop.png",
    fullPage: true,
  });
  const excel = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất Excel", exact: true }).click();
  await (await excel).saveAs(out + "/nhan-xet-mau.xlsx");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: out + "/feedback-mobile.png", fullPage: true });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  );
  await page.getByLabel("Lớp", { exact: true }).selectOption("6");
  assert.equal(
    await page
      .getByLabel("Dán một cột họ tên từ Excel (không dán dòng tiêu đề)")
      .inputValue(),
    "",
  );
  await page.getByLabel("Loại đánh giá").selectOption("commentOnly");
  await page.getByLabel(/Dán một cột họ tên/).fill("Học sinh minh họa");
  await page
    .getByRole("button", { name: "Tạo danh sách", exact: true })
    .click();
  assert.deepEqual(
    await page
      .getByLabel("Mức HS001", { exact: true })
      .locator("option")
      .allTextContents(),
    ["Chọn mức…", "Đạt", "Chưa đạt"],
  );
  assert.deepEqual(errors, []);
  const env = loadEnv("development", root, "LESSON_AI_");
  await writeFile(
    out + "/verification.json",
    JSON.stringify(
      {
        localFixtureUi: true,
        realAiCalled: false,
        projectKeyConfigured: !!env.LESSON_AI_API_KEY,
        privacy:
          "Only pseudonyms, enums and selected lesson context in request",
        mobileWidth: 390,
        pageErrors: errors,
      },
      null,
      2,
    ),
  );
  console.log(
    "PASS local UI: worksheet edit + Word download; roster + pseudonym request + manual edit + XLSX; THCS levels; 390px; no page errors. AI responses are fixtures.",
  );
} finally {
  await browser.close();
  await server.close();
}
