// Loopback-only manual QA. No real accounts, keys or credits. Never run on VPS.
// npm exec --package=tsx -- tsx scripts/manual/exam-preview.ts
import { createServer } from "node:http";
import { createServer as viteServer } from "vite";
import { sampleExam } from "../../tests/fixtures/exam";
import { examWord, partNames } from "../../src/exam/word";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
const out = resolve(process.env.EXAM_OUTPUT_DIR ?? "../deliverables");
await mkdir(out, { recursive: true });
for (const grade of [5, 8])
  for (const part of Object.keys(partNames) as Array<keyof typeof partNames>)
    await writeFile(
      `${out}/toan-${grade}-${part}.docx`,
      await examWord(sampleExam(grade), part),
    );
if (process.argv.includes("--export-only")) process.exit(0);
let count = 0;
const v = await viteServer({
  server: { middlewareMode: true },
  appType: "spa",
  plugins: [
    {
      name: "explicit-local-demo",
      enforce: "pre",
      transformIndexHtml(html) {
        return html.replace(
          "<body>",
          '<body><div style="padding:12px;background:#fff0ba;color:#684c00;text-align:center;font:600 15px system-ui">BẢN KIỂM THỬ · DỮ LIỆU GIẢ LẬP · Không gọi AI thật, không trừ lượt</div>',
        );
      },
    },
  ],
});
createServer((req, res) => {
  if (req.url === "/api/lesson-ai/studio/exam") {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => {
      try {
        const matrix = JSON.parse(data);
        const d = sampleExam(matrix.grade);
        res.setHeader("Content-Type", "application/json");
        res.setHeader("X-Credits-Left", String(10 - ++count));
        res.end(JSON.stringify(d.answer));
      } catch {
        res.writeHead(400);
        res.end("{}");
      }
    });
    return;
  }
  v.middlewares(req, res);
}).listen(5180, "127.0.0.1", () =>
  console.log(
    "Demo giả lập: http://127.0.0.1:5180/giao-vien#soan-de; Word mẫu tại " +
      out,
  ),
);
