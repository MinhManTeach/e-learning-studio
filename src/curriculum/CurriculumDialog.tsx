import { OutcomePicker } from "./OutcomePicker";
import { useEffect, useRef, useState } from "react";
import type { LessonProject } from "../model/schema";
import catalog from "./math2018.json";
import { lessonsFor } from "./books";
import { verbatimOutcomes } from "./verbatim";
import { cleanOutcomes, syncCurriculumPage } from "./lesson";
import { examHandoffKey, lessonExamMatrix } from "./examBridge";
import "./curriculum.css";

const subjects = [
  "Toán",
  "Tiếng Việt",
  "Ngữ văn",
  "Tự nhiên và Xã hội",
  "Khoa học",
  "Khoa học tự nhiên",
  "Lịch sử và Địa lí",
  "Ngoại ngữ 1",
  "Tin học và Công nghệ",
  "Tin học",
  "Công nghệ",
  "Ngoại ngữ",
  "Đạo đức",
  "Giáo dục công dân",
  "Âm nhạc",
  "Mĩ thuật",
  "Giáo dục thể chất",
  "Hoạt động trải nghiệm",
];
export function CurriculumDialog({
  project,
  apply,
  close,
}: {
  project: LessonProject;
  apply: (p: LessonProject) => void;
  close: () => void;
}) {
  const [subject, setSubject] = useState(project.metadata.subject || "Toán");
  const [grade, setGrade] = useState(
    Number(project.metadata.curriculumGrade || project.metadata.grade) || 1,
  );
  const [topic, setTopic] = useState(project.metadata.topic);
  const [selected, setSelected] = useState(
    project.objectives.curriculumOutcomes,
  );
  const [outcomeTopic, setOutcomeTopic] = useState("");
  const [error, setError] = useState("");
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.showModal();
    return () => {
      ref.current?.close();
      previous?.focus();
    };
  }, []);
  const topics = catalog.topics.filter(
    (t) => t.subject === subject && t.grade === grade,
  );
  const suggestion = topics.find(
    (t) => t.id === outcomeTopic || t.topic === topic,
  );
  function reset() {
    setTopic("");
    setOutcomeTopic("");
    setSelected([]);
  }
  function updated() {
    const importedSource = verbatimOutcomes.find(
      (o) =>
        o.subject === subject &&
        o.lop === grade &&
        selected.includes(o.yccd_nguyen_van),
    );
    return syncCurriculumPage({
      ...project,
      metadata: {
        ...project.metadata,
        subject,
        grade: String(grade),
        curriculumGrade: String(grade),
        targetAudienceGrade: String(grade),
        topic,
      },
      objectives: {
        ...project.objectives,
        curriculumOutcomes: cleanOutcomes(selected),
        curriculumSource: suggestion
          ? {
              title: catalog.source.title,
              url: catalog.source.url,
            }
          : importedSource
            ? {
                title: `${importedSource.file_nguon}, tr. ${importedSource.trang}`,
                url: importedSource.link,
              }
            : undefined,
      },
    });
  }
  function save(exam = false) {
    try {
      if (!topic.trim())
        throw new Error("Nhập bài hoặc chủ đề trước khi áp dụng.");
      const outcomes = cleanOutcomes(selected);
      if (outcomes.length > 100 || outcomes.some((text) => text.length > 6000))
        throw new Error(
          "Tối đa 100 YCCĐ, mỗi yêu cầu tối đa 6000 ký tự. Hãy rút gọn trước khi áp dụng.",
        );
      if (topic.length > 500)
        throw new Error("Tên bài / chủ đề tối đa 500 ký tự.");
      const p = updated();
      // Prepare and validate before applying; storage failures leave the dialog open.
      let examToken = "";
      if (exam) {
        if (!p.objectives.curriculumOutcomes.length)
          throw new Error(
            "Chọn hoặc nhập ít nhất một YCCĐ để chuyển sang soạn đề.",
          );
        examToken = crypto.randomUUID();
        localStorage.setItem(
          examHandoffKey + examToken,
          JSON.stringify({
            matrix: lessonExamMatrix(p),
            expires: Date.now() + 3600000,
          }),
        );
      }
      apply(p);
      close();
      if (exam)
        window.open(
          `/giao-vien?lessonExam=${examToken}#soan-de`,
          "_blank",
          "noopener",
        );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chưa lưu được YCCĐ.");
    }
  }
  return (
    <dialog
      ref={ref}
      className="curriculum-dialog"
      aria-labelledby="curriculum-title"
      onCancel={close}
    >
      <header>
        <h2 id="curriculum-title">Yêu cầu cần đạt của bài giảng</h2>
        <button onClick={close} aria-label="Đóng chọn YCCĐ">
          ×
        </button>
      </header>
      <p>
        Chọn môn, lớp và chủ đề; tick gợi ý phù hợp hoặc nhập yêu cầu riêng.
        Thay môn/lớp sẽ bỏ lựa chọn trong cửa sổ này; bài chỉ đổi khi bấm Áp
        dụng.
      </p>
      <div className="curriculum-filters">
        <label>
          Môn học
          <select
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              reset();
            }}
          >
            {[...new Set([...subjects, subject])].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Lớp
          <select
            value={grade}
            onChange={(e) => {
              setGrade(Number(e.target.value));
              reset();
            }}
          >
            {Array.from({ length: 9 }, (_, i) => i + 1).map((g) => (
              <option key={g} value={g}>
                Lớp {g}
              </option>
            ))}
          </select>
        </label>
        <label>
          Bài / chủ đề
          <input
            list="curriculum-topics"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Chọn gợi ý hoặc nhập tên bài"
          />
          <datalist id="curriculum-topics">
            {topics.map((t) => (
              <option key={t.id} value={t.topic} />
            ))}
          </datalist>
        </label>
      </div>
      {!!lessonsFor(subject, grade).length && (
        <label>
          Bài trong SGK Kết nối tri thức với cuộc sống
          <select
            aria-label="Bài Kết nối tri thức"
            value={
              lessonsFor(subject, grade).find((l) => l.display === topic)?.id ||
              ""
            }
            onChange={(e) => {
              const l = lessonsFor(subject, grade).find(
                (l) => l.id === e.target.value,
              );
              if (l) setTopic(l.display);
            }}
          >
            <option value="">Chọn bài…</option>
            {lessonsFor(subject, grade).map((l) => (
              <option key={l.id} value={l.id}>
                Tập {l.volume} · {l.display}
                {l.needsReview ? " — cần đối chiếu" : ""}
              </option>
            ))}
          </select>
          <small>
            Tên bài từ báo cáo bàn giao 10/12/2026, cần đối chiếu bản sách. Môn
            mới chưa có YCCĐ nguyên văn; giáo viên tự nhập.
          </small>
        </label>
      )}
      <OutcomePicker
        key={subject + grade + topic}
        subject={subject}
        grade={grade}
        topic={topic}
        selected={selected}
        onChange={setSelected}
      />
      {!!topics.length && (
        <label>
          Gợi ý chủ đề trong chương trình
          <select
            value={suggestion?.id || ""}
            onChange={(e) => setOutcomeTopic(e.target.value)}
          >
            <option value="">Chọn chủ đề…</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.topic}
              </option>
            ))}
          </select>
        </label>
      )}
      {suggestion ? (
        <fieldset>
          <legend>Gợi ý YCCĐ — Toán {grade}</legend>
          {suggestion.outcomes.map((text) => (
            <label className="curriculum-check" key={text}>
              <input
                type="checkbox"
                checked={selected.includes(text)}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [...selected, text]
                      : selected.filter((s) => s !== text),
                  )
                }
              />
              {text}
            </label>
          ))}
          <p className="curriculum-source">
            Nguồn gợi ý:{" "}
            <a
              href={`${catalog.source.url}#page=${suggestion.page}`}
              target="_blank"
              rel="noreferrer"
            >
              {catalog.source.title}, tr. {suggestion.page}
            </a>
            .
          </p>
        </fieldset>
      ) : !verbatimOutcomes.some(
          (o) => o.subject === subject && o.lop === grade,
        ) ? (
        <p role="status">
          {subject === "Toán"
            ? "Chọn một chủ đề có trong danh mục để xem gợi ý; bài khác có thể nhập YCCĐ bên dưới."
            : "Môn này chưa có danh mục gợi ý đã đối chiếu. Thầy cô nhập YCCĐ từ chương trình môn học hoặc giáo án bên dưới."}
        </p>
      ) : null}
      <p className="curriculum-source">
        {subject === "Toán"
          ? catalog.source.scope
          : "YCCĐ từ CSV bàn giao, giữ nguyên câu chữ và dẫn file/trang/link. Giáo viên kiểm tra sự phù hợp trước khi dùng."}
      </p>
      <label>
        YCCĐ đã chọn / tự chỉnh sửa (mỗi dòng một yêu cầu)
        <textarea
          rows={6}
          value={selected.join("\n")}
          onChange={(e) => setSelected(e.target.value.split("\n"))}
        />
      </label>
      <p>
        YCCĐ sẽ xuất hiện ở trang mục tiêu riêng trong bài giảng và gói SCORM,
        đồng thời được gửi cho AI thiết kế hoạt động.
      </p>
      {error && <p role="alert">{error}</p>}
      <footer>
        <button onClick={close}>Hủy</button>
        <button onClick={() => save(true)}>Áp dụng và mở soạn đề</button>
        <button className="primary" onClick={() => save()}>
          Áp dụng YCCĐ
        </button>
      </footer>
    </dialog>
  );
}
