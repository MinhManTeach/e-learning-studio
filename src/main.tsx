import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
const ExamStudio = lazy(() =>
  import("./exam/ExamStudio").then((m) => ({ default: m.ExamStudio })),
);
import { App } from "./App";
import "./styles.css";
import "./lesson-themes.css";
import "./kids-theme.css";
import "./import/import.css";
import "./dashboard.css";
createRoot(document.getElementById("root")!).render(
  location.hash === "#soan-de" ? (
    <Suspense
      fallback={<div className="startup">Đang mở không gian soạn đề…</div>}
    >
      <ExamStudio />
    </Suspense>
  ) : (
    <App />
  ),
);
window.addEventListener("hashchange", () => location.reload());
