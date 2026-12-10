// Keep the public HTML usable without JavaScript and identical to the React menu.
import { readFileSync, writeFileSync } from "node:fs";
const groups = JSON.parse(
  readFileSync(new URL("../src/navigation/teacher-menu.json", import.meta.url)),
);
export const menu = `<nav class="teacher-nav" aria-label="Chính">
  <a href="/">Trang chủ</a>
  <details class="teacher-menu">
    <summary aria-expanded="false">Giáo viên</summary>
    <div class="teacher-panel">
${groups.map((group) => `      <section aria-label="${group.title}"><h2>${group.title}</h2>\n${group.links.map((link) => `        <a href="${link.href}">${link.label}</a>`).join("\n")}\n      </section>`).join("\n")}
    </div>
  </details>
</nav>`;
export const pages = ["trang-chu.html", "hoc-sinh.html", "tro-choi.html"];
if (process.argv.includes("--write"))
  for (const page of pages) {
    const path = new URL("../public/" + page, import.meta.url);
    let html = readFileSync(path, "utf8");
    html = html.replace(
      /<nav class="(?:site-nav|teacher-nav)" aria-label="Chính">[\s\S]*?<\/nav>/,
      menu,
    );
    if (!html.includes("/teacher-menu.css"))
      html = html.replace(
        "</head>",
        '  <link rel="stylesheet" href="/teacher-menu.css" />\n    <script src="/teacher-menu.js" defer></script>\n  </head>',
      );
    writeFileSync(path, html);
  }
