import { outcomeMismatchMessage } from "../curriculum/outcomeErrors";
import { OutcomePicker } from "../curriculum/OutcomePicker";
import { lessonsFor } from "../curriculum/books";
import {
  periodicSubjects,
  periodicTerms,
  periodicSelection,
  isReadingSubject,
  primaryVietnameseNote,
} from "./primary";
import { consumeLessonExam } from "../curriculum/examBridge";
import { TeacherNavigation } from "../navigation/TeacherNavigation";
import { formatPoints, formatPointText } from "./format";
import { PointInput } from "./PointInput";
import { useEffect, useState } from "react";
import { AccountBar } from "../account/AccountBar";
import {
  preset,
  matrixErrors,
  validateAnswer,
  summaries,
  matrixRows,
  kinds,
  levels,
  levelNames,
  kindNames,
  type Matrix,
  type ExamDraft,
  type ExamAnswer,
} from "./model";
import { listExams, saveExam } from "./storage";
import type { WordPart } from "./word";
const partNames = {
  matrix: "Ma trận",
  specification: "Bản đặc tả",
  exam: "Đề kiểm tra",
  answers: "Đáp án và hướng dẫn chấm",
};
import "./exam.css";
const newDraft = (): ExamDraft => ({
  id: crypto.randomUUID(),
  updatedAt: new Date().toISOString(),
  matrix: (() => {
    try {
      const token =
        new URLSearchParams(location.search).get("lessonExam") || "";
      return consumeLessonExam(localStorage, token) || preset();
    } catch {
      return preset();
    }
  })(),
  reviewed: false,
});
export function ExamStudio() {
  const [draft, setDraft] = useState<ExamDraft>(newDraft),
    [step, setStep] = useState(1),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [saved, setSaved] = useState<ExamDraft[]>([]);
  const m = draft.matrix,
    errors = matrixErrors(m);
  useEffect(() => {
    void listExams()
      .then(setSaved)
      .catch(() =>
        setError("Chưa mở được kho đề. Hãy cho phép trình duyệt lưu dữ liệu."),
      );
  }, []);
  function change(matrix: Matrix) {
    setDraft((d) => ({ ...d, matrix, answer: undefined, reviewed: false }));
    setNotice("");
  }
  function editAnswer(answer: ExamAnswer) {
    setDraft((d) => ({ ...d, answer, reviewed: false }));
    setNotice("");
  }
  function updateQuestion(
    index: number,
    key: "prompt" | "answer" | "rubric" | "requirement",
    value: string,
  ) {
    if (draft.answer)
      editAnswer({
        ...draft.answer,
        questions: draft.answer.questions.map((q, i) =>
          i === index ? { ...q, [key]: value } : q,
        ),
      });
  }
  async function save() {
    try {
      const d = { ...draft, updatedAt: new Date().toISOString() };
      await saveExam(d);
      setDraft(d);
      setSaved(await listExams());
      setNotice("Đã lưu đề trên trình duyệt này.");
      setError("");
    } catch {
      setError(
        "Chưa lưu được đề. Kiểm tra nội dung và quyền lưu dữ liệu trình duyệt.",
      );
    }
  }
  async function generate() {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (errors.length) throw new Error(errors.join(" "));
      const res = await fetch("/api/lesson-ai/studio/exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(m),
      });
      const value = await res.json();
      if (!res.ok) {
        const messages: Record<string, string> = {
          AUTH_REQUIRED: "Hãy đăng nhập bằng Google để tạo đề AI.",
          AI_NO_CREDITS: "Đã hết lượt AI. Mua thêm lượt ở mục tài khoản.",
          AI_ONE_AT_A_TIME:
            "Một yêu cầu AI khác đang chạy. Hãy đợi yêu cầu đó xong.",
          AI_CONFIGURATION: "AI chưa được cấu hình trên máy này.",
          AI_OUTCOME_MISMATCH: outcomeMismatchMessage,
          AI_EXAM_MISMATCH:
            "AI trả đề không khớp ma trận. Chưa trừ lượt; hãy thử lại.",
        };
        throw new Error(
          messages[value.error] ||
            "Chưa tạo được đề. Chưa trừ lượt AI; hãy thử lại.",
        );
      }
      const answer = validateAnswer(m, value);
      setDraft((d) => ({ ...d, answer, reviewed: false }));
      setStep(3);
      setNotice(
        "Đã tạo bản nháp. Kiểm tra kiến thức, lời giải, yêu cầu cần đạt và biểu điểm trước khi xuất.",
      );
      window.dispatchEvent(new Event("account-changed"));
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message === "AI_OUTCOME_MISMATCH"
            ? outcomeMismatchMessage
            : e.message
          : "Chưa tạo được đề.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function exportPart(part: WordPart) {
    try {
      const { downloadWord } = await import("./word");
      await downloadWord(draft, part);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chưa xuất được Word.");
    }
  }
  const number = (value: string) => (value === "" ? 0 : Number(value));
  return (
    <div className="exam-studio">
      <header>
        <a href="/giao-vien">← Kho bài giảng</a>
        <strong>lopso · Soạn đề kiểm tra</strong>
        <TeacherNavigation />
        <AccountBar />
      </header>
      <main>
        <OutcomePicker
          key={m.subject + m.grade + m.topics}
          subject={m.subject}
          grade={m.grade}
          topic={m.topics}
          selected={m.curriculumOutcomes || []}
          onChange={(curriculumOutcomes) =>
            change({ ...m, curriculumOutcomes })
          }
          disabled={busy}
        />
        {m.curriculumOutcomes !== undefined && (
          <section className="exam-card">
            <h2>YCCĐ từ bài giảng</h2>
            <label>
              Yêu cầu cần đạt (mỗi dòng một yêu cầu)
              <textarea
                value={m.curriculumOutcomes.join("\n")}
                onChange={(e) =>
                  change({
                    ...m,
                    curriculumOutcomes: e.target.value
                      .split("\n")
                      .filter((s) => s.trim()),
                  })
                }
              />
            </label>
            <p>Kiểm tra ma trận và phân bổ câu hỏi trước khi dùng AI.</p>
          </section>
        )}
        <div className="exam-heading">
          <div>
            <span className="exam-pill">KHÔNG GIAN GIÁO VIÊN</span>
            <h1>Đề kiểm tra, bắt đầu từ ma trận</h1>
            <p>
              Thiết lập → Ma trận miễn phí → AI soạn nháp → Thầy cô rà soát →
              Xuất Word
            </p>
          </div>
          <button
            disabled={busy}
            onClick={() => {
              setDraft(newDraft());
              setStep(1);
              setError("");
              setNotice("");
            }}
          >
            Tạo đề mới
          </button>
        </div>
        <nav aria-label="Các bước soạn đề">
          {["Thiết lập", "Ma trận", "Rà soát và xuất"].map((s, i) => (
            <button
              key={s}
              disabled={busy || (i === 2 && !draft.answer)}
              aria-current={step === i + 1 ? "step" : undefined}
              onClick={() => setStep(i + 1)}
            >
              {i + 1}. {s}
            </button>
          ))}
        </nav>
        {error && (
          <p role="alert" className="exam-error">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="exam-notice">
            {notice}
          </p>
        )}
        <fieldset disabled={busy} className="exam-body">
          <legend className="sr-only">Soạn đề</legend>
          {step === 1 && (
            <section className="exam-card">
              <h2>1. Thông tin đề kiểm tra</h2>
              <div className="exam-grid">
                <label>
                  Cấp học
                  <select
                    value={m.grade <= 5 ? "primary" : "secondary"}
                    onChange={(e) =>
                      change(preset(e.target.value === "primary" ? 5 : 8))
                    }
                  >
                    <option value="primary">Tiểu học · lớp 1–5</option>
                    <option value="secondary">THCS · lớp 6–9</option>
                  </select>
                </label>
                <label>
                  Lớp
                  <select
                    aria-label="Lớp"
                    value={m.grade}
                    onChange={(e) =>
                      change(
                        m.grade <= 5
                          ? periodicSelection(m, {
                              grade: Number(e.target.value),
                            })
                          : preset(Number(e.target.value), m.subject),
                      )
                    }
                  >
                    {(m.grade <= 5 ? [1, 2, 3, 4, 5] : [6, 7, 8, 9]).map(
                      (g) => (
                        <option key={g} value={g}>
                          Lớp {g}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <label>
                  Môn học
                  <select
                    aria-label="Môn học"
                    value={m.subject}
                    onChange={(e) =>
                      change(
                        m.grade <= 5
                          ? periodicSelection(m, { subject: e.target.value })
                          : preset(m.grade, e.target.value),
                      )
                    }
                  >
                    {(m.grade <= 5
                      ? periodicSubjects(m.grade, m.term)
                      : [
                          "Toán",
                          "Ngữ văn",
                          "Ngoại ngữ 1",
                          "Khoa học tự nhiên",
                          "Lịch sử và Địa lí",
                          "Tin học",
                          "Công nghệ",
                          "GDCD",
                        ]
                    ).map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Kỳ kiểm tra
                  <select
                    aria-label="Kỳ kiểm tra"
                    value={m.term}
                    onChange={(e) =>
                      change(
                        m.grade <= 5
                          ? periodicSelection(m, { term: e.target.value })
                          : { ...m, term: e.target.value },
                      )
                    }
                  >
                    {(m.grade <= 5
                      ? periodicTerms(m.grade)
                      : [
                          "Giữa học kỳ I",
                          "Cuối học kỳ I",
                          "Giữa học kỳ II",
                          "Cuối năm học",
                        ]
                    ).map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Thời gian (phút)
                  <input
                    type="number"
                    min="15"
                    max="180"
                    value={m.minutes}
                    onChange={(e) =>
                      change({ ...m, minutes: number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Cách chấm Đúng/Sai
                  <select
                    value={m.scoring}
                    onChange={(e) =>
                      change({
                        ...m,
                        scoring: e.target.value as Matrix["scoring"],
                      })
                    }
                  >
                    <option value="linear">Tuyến tính · chia đều 4 ý</option>
                    <option value="tiered">
                      Phân bậc · tham khảo THPT (1 điểm/câu)
                    </option>
                  </select>
                </label>
                <label>
                  Phòng / Sở giáo dục
                  <input
                    value={m.department}
                    onChange={(e) =>
                      change({ ...m, department: e.target.value })
                    }
                  />
                </label>
                <label>
                  Tên trường
                  <input
                    value={m.school}
                    onChange={(e) => change({ ...m, school: e.target.value })}
                  />
                </label>
              </div>
              {m.grade <= 5 && (
                <label>
                  Bài Kết nối tri thức
                  <select
                    aria-label="Bài Kết nối tri thức"
                    value={
                      lessonsFor(m.subject, m.grade).find(
                        (l) => l.display === m.topics,
                      )?.id || ""
                    }
                    onChange={(e) => {
                      const l = lessonsFor(m.subject, m.grade).find(
                        (l) => l.id === e.target.value,
                      );
                      if (l) change({ ...m, topics: l.display });
                    }}
                  >
                    <option value="">
                      Chọn bài hoặc nhập nội dung bên dưới…
                    </option>
                    {lessonsFor(m.subject, m.grade).map((l) => (
                      <option key={l.id} value={l.id}>
                        Tập {l.volume} · {l.display}
                        {l.needsReview ? " — cần đối chiếu" : ""}
                      </option>
                    ))}
                  </select>
                  <small>
                    Danh mục môn mới hiện có lớp 4–5, tên bài cần đối chiếu.
                    Giáo viên tự nhập YCCĐ nguyên văn; chưa nạp câu tóm tắt từ
                    CSV.
                  </small>
                </label>
              )}
              <label>
                Nội dung / chủ đề / bài học
                <textarea
                  rows={4}
                  value={m.topics}
                  onChange={(e) => change({ ...m, topics: e.target.value })}
                />
              </label>
              <p className="exam-hint">
                {m.grade <= 5
                  ? "Tiểu học: đề bám yêu cầu cần đạt theo 3 mức; kết quả toàn bài không cho điểm thập phân. Không tự áp dụng công thức làm tròn. Giữa kỳ theo TT 27: lớp 4–5, Toán và Tiếng Việt. Chọn môn theo chương trình từng lớp."
                  : "THCS: tỉ lệ 40/30/30 và bốn dạng câu chỉ là mẫu tham khảo phụ lục CV 7991. Điều chỉnh theo hướng dẫn của Sở và nhà trường."}
              </p>
              {m.grade <= 5 && m.subject === "Ngoại ngữ 1" && (
                <p className="exam-hint">
                  Bài, ngữ liệu và đáp án bằng tiếng Anh; hướng dẫn chấm bằng
                  tiếng Việt. Kịch bản nghe dành cho giáo viên đọc, chưa có tệp
                  âm thanh; phần Nói do trường tổ chức riêng.
                </p>
              )}
              {(m.grade === 5 || m.grade === 9) && (
                <p className="exam-hint">
                  Lớp cuối cấp: kiểm tra hướng dẫn đề chung của Sở. Không dùng
                  bản nháp này để thay đề do Sở cung cấp.
                </p>
              )}
              {isReadingSubject(m.subject) && (
                <p className="exam-hint">
                  {m.subject === "Tiếng Việt"
                    ? primaryVietnameseNote
                    : "Ngữ văn: Đọc hiểu + Viết."}{" "}
                  Giáo viên cần xác minh ngữ liệu ngoài SGK và nguồn, không áp
                  dụng tỉ lệ điểm cố định.
                </p>
              )}
              <button className="exam-primary" onClick={() => setStep(2)}>
                Lập ma trận · không tốn lượt
              </button>
            </section>
          )}
          {step === 2 && (
            <section className="exam-card">
              <h2>2. Bảng ma trận có thể sửa</h2>
              <p>
                Mỗi hàng là một ô theo chủ đề × dạng câu × mức độ. Điểm ghi dưới
                đây là tổng điểm của ô.
              </p>
              <div className="exam-table-wrap">
                <table aria-label="Ma trận theo chủ đề và mức độ">
                  <thead>
                    <tr>
                      {[
                        "Chủ đề / Nội dung",
                        ...levels.map((l) => levelNames[l]),
                        "Tổng",
                      ].map((t) => (
                        <th key={t}>{t}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matrixRows(m).map((row, i) => (
                      <tr key={i}>
                        {row.map((v, j) => (
                          <td key={j} style={{ whiteSpace: "pre-line" }}>
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h3>Chỉnh phân bổ từng ô</h3>
              <div className="exam-table-wrap">
                <table>
                  <thead>
                    <tr>
                      {[
                        "Chủ đề / Nội dung",
                        "Dạng câu",
                        "Mức độ",
                        "Số câu",
                        "Điểm ô",
                        "",
                      ].map((t, i) => (
                        <th key={i}>{t}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {m.cells.map((c, i) => (
                      <tr key={c.id}>
                        <td>
                          <input
                            aria-label={`Chủ đề ô ${i + 1}`}
                            value={c.topic}
                            onChange={(e) =>
                              change({
                                ...m,
                                cells: m.cells.map((v, j) =>
                                  j === i ? { ...v, topic: e.target.value } : v,
                                ),
                              })
                            }
                          />
                        </td>
                        <td>
                          <select
                            aria-label={`Dạng ô ${i + 1}`}
                            value={c.kind}
                            onChange={(e) =>
                              change({
                                ...m,
                                cells: m.cells.map((v, j) =>
                                  j === i
                                    ? {
                                        ...v,
                                        kind: e.target.value as typeof c.kind,
                                      }
                                    : v,
                                ),
                              })
                            }
                          >
                            {kinds
                              .filter((k) => m.grade > 5 || k !== "trueFalse")
                              .map((k) => (
                                <option key={k} value={k}>
                                  {kindNames[k]}
                                </option>
                              ))}
                          </select>
                        </td>
                        <td>
                          <select
                            aria-label={`Mức ô ${i + 1}`}
                            value={c.level}
                            onChange={(e) =>
                              change({
                                ...m,
                                cells: m.cells.map((v, j) =>
                                  j === i
                                    ? {
                                        ...v,
                                        level: e.target.value as typeof c.level,
                                      }
                                    : v,
                                ),
                              })
                            }
                          >
                            {levels.map((l) => (
                              <option key={l} value={l}>
                                {levelNames[l]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            aria-label={`Số câu ô ${i + 1}`}
                            type="number"
                            min="1"
                            max="40"
                            value={c.count}
                            onChange={(e) =>
                              change({
                                ...m,
                                cells: m.cells.map((v, j) =>
                                  j === i
                                    ? { ...v, count: number(e.target.value) }
                                    : v,
                                ),
                              })
                            }
                          />
                        </td>
                        <td>
                          <PointInput
                            label={`Điểm ô ${i + 1}`}
                            value={c.points}
                            onChange={(value) =>
                              change({
                                ...m,
                                cells: m.cells.map((v, j) =>
                                  j === i ? { ...v, points: value } : v,
                                ),
                              })
                            }
                          />
                        </td>
                        <td>
                          <button
                            aria-label={`Xóa ô ${i + 1}`}
                            onClick={() =>
                              change({
                                ...m,
                                cells: m.cells.filter((_, j) => j !== i),
                              })
                            }
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                onClick={() =>
                  change({
                    ...m,
                    cells: [
                      ...m.cells,
                      {
                        id: crypto.randomUUID(),
                        topic: "Chủ đề mới",
                        kind: "essay",
                        level: "apply",
                        count: 1,
                        points: 1,
                      },
                    ],
                  })
                }
              >
                + Thêm ô ma trận
              </button>
              <div className="exam-totals">
                <strong>
                  Tổng {m.cells.reduce((s, c) => s + c.count, 0)} câu ·{" "}
                  {formatPoints(m.cells.reduce((s, c) => s + c.points, 0))}
                  /10 điểm
                </strong>
                {summaries(m).map((s) => (
                  <span key={s.level}>
                    {levelNames[s.level]}: {formatPoints(s.points * 10)}%
                  </span>
                ))}
              </div>
              {errors.map((s) => (
                <p className="exam-error" key={s}>
                  {s}
                </p>
              ))}
              <div className="exam-actions">
                <button
                  disabled={!!errors.length}
                  onClick={() => void exportPart("matrix")}
                >
                  Xuất ma trận Word
                </button>
                <button
                  className="exam-primary"
                  disabled={!!errors.length || busy}
                  onClick={() => void generate()}
                >
                  {busy
                    ? "AI đang soạn đề…"
                    : "AI soạn đặc tả, đề và đáp án · 1 lượt"}
                </button>
              </div>
              <p className="exam-hint">
                Dùng chung 1 lượt miễn phí/tháng và lượt mua. Chỉ trừ khi kết
                quả qua kiểm tra cấu trúc khớp ma trận. AI có thể sai kiến thức;
                thầy cô phải thẩm định.
              </p>
            </section>
          )}
          {step === 3 && draft.answer && (
            <section className="exam-card">
              <h2>3. Rà soát từng câu</h2>
              <p>
                Kiểm tra yêu cầu cần đạt, mức độ, ngữ liệu, đáp án và cách chia
                điểm. Mọi chỉnh sửa sẽ hủy xác nhận cũ.
              </p>
              {(isReadingSubject(m.subject) ||
                (m.grade <= 5 && m.subject === "Ngoại ngữ 1")) && (
                <>
                  <label>
                    Ngữ liệu đọc hiểu
                    <textarea
                      rows={6}
                      value={draft.answer.reading}
                      onChange={(e) =>
                        editAnswer({
                          ...draft.answer!,
                          reading: e.target.value,
                        })
                      }
                    />
                  </label>
                  <label>
                    Nguồn ngữ liệu
                    <input
                      value={draft.answer.readingSource}
                      onChange={(e) =>
                        editAnswer({
                          ...draft.answer!,
                          readingSource: e.target.value,
                        })
                      }
                    />
                  </label>
                </>
              )}
              {m.grade <= 5 && m.subject === "Ngoại ngữ 1" && (
                <label>
                  Kịch bản nghe — chỉ dành cho giáo viên
                  <textarea
                    aria-label="Kịch bản nghe"
                    value={draft.answer.listeningScript || ""}
                    onChange={(e) =>
                      editAnswer({
                        ...draft.answer!,
                        listeningScript: e.target.value,
                      })
                    }
                  />
                </label>
              )}
              {draft.answer.questions.map((q, i) => (
                <article className="exam-question" key={q.id}>
                  <h3>
                    {m.subject === "Tin học và Công nghệ"
                      ? `[${m.cells.find((c) => c.id === q.cellId)?.topic.startsWith("Tin học") ? "Tin học" : "Công nghệ"}] `
                      : ""}{" "}
                    Câu {q.id} · {kindNames[q.kind]} · {levelNames[q.level]} ·{" "}
                    {formatPoints(q.points)} điểm
                  </h3>
                  <label>
                    Yêu cầu cần đạt
                    <textarea
                      value={formatPointText(q.requirement)}
                      onChange={(e) =>
                        updateQuestion(i, "requirement", e.target.value)
                      }
                    />
                  </label>
                  <label>
                    Nội dung câu hỏi
                    <textarea
                      rows={3}
                      value={formatPointText(q.prompt)}
                      onChange={(e) =>
                        updateQuestion(i, "prompt", e.target.value)
                      }
                    />
                  </label>
                  {q.options.map((o, j) => (
                    <label key={j}>
                      {q.kind === "choice" ? "ABCD"[j] : "abcd"[j]})
                      <input
                        value={o}
                        onChange={(e) =>
                          editAnswer({
                            ...draft.answer!,
                            questions: draft.answer!.questions.map((v, k) =>
                              k === i
                                ? {
                                    ...v,
                                    options: v.options.map((s, t) =>
                                      t === j ? e.target.value : s,
                                    ),
                                  }
                                : v,
                            ),
                          })
                        }
                      />
                    </label>
                  ))}
                  <div className="exam-grid">
                    <label>
                      Đáp án
                      {q.kind === "choice" || q.kind === "trueFalse" ? (
                        <input
                          value={formatPointText(q.answer)}
                          onChange={(e) =>
                            updateQuestion(i, "answer", e.target.value)
                          }
                        />
                      ) : (
                        <textarea
                          value={formatPointText(q.answer)}
                          onChange={(e) =>
                            updateQuestion(i, "answer", e.target.value)
                          }
                        />
                      )}
                    </label>
                    <label>
                      Hướng dẫn chấm
                      <textarea
                        rows={3}
                        value={formatPointText(q.rubric)}
                        onChange={(e) =>
                          updateQuestion(i, "rubric", e.target.value)
                        }
                      />
                    </label>
                  </div>
                </article>
              ))}
              <label className="exam-review">
                <input
                  type="checkbox"
                  checked={draft.reviewed}
                  onChange={(e) => {
                    try {
                      validateAnswer(m, draft.answer);
                      setDraft({ ...draft, reviewed: e.target.checked });
                      setError("");
                    } catch {
                      setError(
                        "Nội dung chưa hợp lệ: kiểm tra đủ 4 lựa chọn/ý, đáp án và hướng dẫn chấm.",
                      );
                    }
                  }}
                />{" "}
                Tôi đã rà soát kiến thức, ngữ liệu, đáp án và hướng dẫn chấm;
                chịu trách nhiệm khi sử dụng.
              </label>
              <div className="exam-actions">
                {(Object.keys(partNames) as WordPart[]).map((p) => (
                  <button
                    key={p}
                    disabled={!draft.reviewed}
                    onClick={() => void exportPart(p)}
                  >
                    Word · {partNames[p]}
                  </button>
                ))}
              </div>
              <p className="exam-hint">
                Xuất thành 4 tệp riêng. Đặc tả, đề và đáp án là tài liệu cần bảo
                mật; không đăng cùng ma trận công khai.
              </p>
            </section>
          )}
          <section className="exam-footer">
            <button onClick={() => void save()}>Lưu đề trên trình duyệt</button>
            <label>
              Mở đề đã lưu
              <select
                value=""
                onChange={(e) => {
                  const d = saved.find((v) => v.id === e.target.value);
                  if (d) {
                    setDraft(d);
                    setStep(d.answer ? 3 : 2);
                    setError("");
                    setNotice("Đã mở bản lưu.");
                  }
                }}
              >
                <option value="">Chọn đề…</option>
                {saved.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.matrix.subject} {d.matrix.grade} · {d.matrix.term} ·{" "}
                    {new Date(d.updatedAt).toLocaleString("vi-VN")}
                  </option>
                ))}
              </select>
            </label>
          </section>
        </fieldset>
      </main>
    </div>
  );
}
