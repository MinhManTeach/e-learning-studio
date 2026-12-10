// Run: npx tsx scripts/manual/yccd-sample.ts /absolute/output/folder
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { unzipSync } from "fflate";
import { createProject } from "../../src/model/factories";
import { syncCurriculumPage } from "../../src/curriculum/lesson";
import catalog from "../../src/curriculum/math2018.json";
import { buildLessonPackage } from "../../src/export/package";
import { buildPlayerBundle } from "../../server/playerBundlePlugin";

const output = resolve(process.argv[2]);
await mkdir(output, { recursive: true });
const project = createProject("Cộng số thập phân — Toán 5");
project.metadata = {
  ...project.metadata,
  subject: "Toán",
  grade: "5",
  curriculumGrade: "5",
  topic: "Các phép tính với số thập phân",
};
const topic = catalog.topics.find(
  (t) => t.grade === 5 && t.topic === project.metadata.topic,
)!;
project.objectives.curriculumOutcomes = [
  topic.outcomes[0],
  "Vận dụng phép cộng số thập phân để tính tiền mua đồ dùng học tập.",
];
project.objectives.curriculumSource = {
  title: catalog.source.title,
  url: catalog.source.url,
  page: topic.page,
};
project.settings.requireQuiz = false;
project.slides[0].title = project.metadata.projectTitle;
const lesson = syncCurriculumPage(project);
await writeFile(
  resolve(output, "bai-giang-yccd.json"),
  JSON.stringify(lesson, null, 2),
);
const bundle = await buildPlayerBundle(process.cwd());
for (const scorm of ["1.2", "2004"] as const) {
  const pkg = await buildLessonPackage(
    lesson,
    { get: async () => undefined },
    bundle,
    { scorm },
  );
  await writeFile(resolve(output, pkg.fileName), pkg.bytes);
  if (scorm === "1.2")
    for (const [path, bytes] of Object.entries(unzipSync(pkg.bytes))) {
      const file = resolve(output, "export-preview", path);
      await mkdir(resolve(file, ".."), { recursive: true });
      await writeFile(file, bytes);
    }
  console.log(`${scorm}: ${pkg.fileName} (${pkg.bytes.length} bytes)`);
}
