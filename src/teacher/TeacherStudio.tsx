import { outcomeMismatchMessage } from "../curriculum/outcomeErrors";
import { OutcomePicker } from "../curriculum/OutcomePicker";
import { useState } from "react";
import { TeacherNavigation } from "../navigation/TeacherNavigation";
import {
  BOOK,
  allowedCategories,
  categoryLabels,
  contextSchema,
  evidenceOptions,
  feedbackPayload,
  levels,
  parseRoster,
  validateTeacherResult,
  type Category,
  type Context,
  type Student,
  type Worksheet,
} from "./model";
import { consumeTeacherContext } from "./bridge";
import { download, feedbackExcel, worksheetWord } from "./export";
import { lessonsFor } from "../curriculum/books";
import { primarySubjects } from "../exam/primary";
import "./teacher.css";
export function TeacherStudio() {
  const [tab, setTab] = useState(
    location.hash === "#nhan-xet" ? "feedback" : "worksheet",
  );
  const [context, setContext] = useState<Context>(
    () =>
      consumeTeacherContext(
        localStorage,
        new URLSearchParams(location.search).get("teacherMaterial") || "",
      ) || { book: BOOK, subject: "Toán", grade: 1, topic: "", outcomes: [] },
  );
  const [category, setCategory] = useState<Category>("subject"),
    [roster, setRoster] = useState(""),
    [students, setStudents] = useState<Student[]>([]),
    [worksheet, setWorksheet] = useState<Worksheet>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const changeContext = (patch: Partial<Context>) => {
    setContext({ ...context, ...patch });
    setWorksheet(undefined);
    setStudents([]);
    setRoster("");
  };
  const changeCategory = (value: Category) => {
    setCategory(value);
    setStudents(
      students.map((s) => ({
        ...s,
        level: "",
        comment: "",
      })),
    );
  };
  async function generate() {
    setError("");
    setBusy(true);
    try {
      const checked = contextSchema.parse({
        ...context,
        outcomes: context.outcomes.map((o) => o.trim()).filter(Boolean),
      });
      const payload =
        tab === "worksheet"
          ? { kind: "worksheet", context: checked }
          : feedbackPayload(checked, category, students);
      const response = await fetch("/api/lesson-ai/studio/teacher", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(
          data.error === "AI_OUTCOME_MISMATCH"
            ? outcomeMismatchMessage
            : response.status === 401
              ? "Đăng nhập để dùng AI."
              : response.status === 402
                ? "Không còn lượt AI. Nạp lượt trong tài khoản để tiếp tục."
                : "Chưa tạo được nội dung AI. Kiểm tra cấu hình hoặc thử lại sau.",
        );
      const result = validateTeacherResult(payload, data);
      if ("tasks" in result) setWorksheet(result);
      else
        setStudents(
          students.map((s) => ({
            ...s,
            comment: result.comments.find((c) => c.id === s.id)!.text,
          })),
        );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message.startsWith("[")
            ? "Điền đầy đủ môn, lớp, bài và ít nhất một YCCĐ; nhận xét cần có danh sách học sinh."
            : e.message === "AI_OUTCOME_MISMATCH"
              ? outcomeMismatchMessage
              : e.message
          : "Chưa thực hiện được.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function exportWord() {
    try {
      if (worksheet)
        download(await worksheetWord(context, worksheet), "phieu-hoc-tap.docx");
    } catch {
      setError("Chưa xuất được Word. Kiểm tra nội dung phiếu.");
    }
  }
  return (
    <div className="teacher-workspace">
      <header className="teacher-heading">
        <a href="/giao-vien">lopso.vn</a>
        <TeacherNavigation />
      </header>
      <main>
        <p className="eyebrow">CÔNG CỤ GIÁO VIÊN · KẾT NỐI TRI THỨC</p>
        <h1>Phiếu học tập & nhận xét</h1>
        <p>
          Tạo ngữ liệu mới theo bài đang dạy. Giáo viên kiểm tra và chỉnh sửa
          trước khi sử dụng.
        </p>
        <div className="teacher-tabs">
          <button
            aria-pressed={tab === "worksheet"}
            disabled={busy}
            onClick={() => {
              setTab("worksheet");
              setError("");
            }}
          >
            Phiếu học tập
          </button>
          <button
            aria-pressed={tab === "feedback"}
            disabled={busy}
            onClick={() => {
              setTab("feedback");
              setError("");
            }}
          >
            Nhận xét học sinh
          </button>
        </div>
        <fieldset disabled={busy} className="teacher-context">
          <legend>Bài học và yêu cầu cần đạt</legend>
          <div className="teacher-fields">
            <label>
              Môn học
              <input
                list="teacher-subjects"
                value={context.subject}
                onChange={(e) =>
                  changeContext({
                    subject: e.target.value,
                    topic: "",
                    outcomes: [],
                  })
                }
              />
            </label>
            <datalist id="teacher-subjects">
              {primarySubjects.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            <label>
              Lớp
              <select
                aria-label="Lớp"
                value={context.grade}
                onChange={(e) => {
                  const grade = Number(e.target.value);
                  changeContext({ grade, topic: "", outcomes: [] });
                  setCategory("subject");
                }}
              >
                {Array.from({ length: 9 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Bài Kết nối tri thức
            <select
              aria-label="Bài Kết nối tri thức"
              value={
                lessonsFor(context.subject, context.grade).find(
                  (l) => l.display === context.topic,
                )?.id || ""
              }
              onChange={(e) => {
                const l = lessonsFor(context.subject, context.grade).find(
                  (l) => l.id === e.target.value,
                );
                if (l) changeContext({ topic: l.display });
              }}
            >
              <option value="">Chọn bài hoặc nhập tên bên dưới…</option>
              {lessonsFor(context.subject, context.grade).map((l) => (
                <option key={l.id} value={l.id}>
                  Tập {l.volume} · {l.display}
                  {l.needsReview ? " — cần đối chiếu" : ""}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tên bài / chủ đề
            <input
              value={context.topic}
              onChange={(e) => changeContext({ topic: e.target.value })}
            />
          </label>
          <OutcomePicker
            key={context.subject + context.grade + context.topic}
            subject={context.subject}
            grade={context.grade}
            topic={context.topic}
            selected={context.outcomes}
            onChange={(outcomes) => changeContext({ outcomes })}
            disabled={busy}
          />
          <label>
            YCCĐ (mỗi dòng một yêu cầu)
            <textarea
              rows={3}
              value={context.outcomes.join("\n")}
              onChange={(e) =>
                changeContext({ outcomes: e.target.value.split("\n") })
              }
            />
          </label>
          <small>
            Bộ sách: {BOOK}. Danh mục từ báo cáo đối chiếu 10/12/2026; các bài
            có cờ cần đối chiếu phải kiểm tra bản sách. Có thể chuyển YCCĐ từ
            bài giảng bằng nút “Phiếu học tập”.
          </small>
        </fieldset>
        {tab === "worksheet" ? (
          <section className="teacher-card">
            <h2>Phiếu học tập</h2>
            <p>
              AI tạo bài tập mới, có chỗ làm bài và ô tự đánh giá. Đáp án nằm ở
              trang riêng trong Word.
            </p>
            <button
              className="teacher-primary"
              disabled={busy}
              onClick={() => void generate()}
            >
              {busy ? "Đang tạo…" : "AI tạo phiếu học tập"}
            </button>
            {worksheet && (
              <>
                <label>
                  Tiêu đề phiếu
                  <input
                    value={worksheet.title}
                    onChange={(e) =>
                      setWorksheet({ ...worksheet, title: e.target.value })
                    }
                  />
                </label>
                <p>
                  Họ và tên: ____________________ Lớp: ____ Ngày: __________
                </p>
                {worksheet.tasks.map((t, i) => (
                  <fieldset key={i}>
                    <legend>Nhiệm vụ {i + 1}</legend>
                    <p>YCCĐ: {t.outcome}</p>
                    <label>
                      Nội dung
                      <textarea
                        aria-label="Nội dung"
                        rows={3}
                        value={t.instruction}
                        onChange={(e) =>
                          setWorksheet({
                            ...worksheet,
                            tasks: worksheet.tasks.map((v, n) =>
                              n === i
                                ? { ...v, instruction: e.target.value }
                                : v,
                            ),
                          })
                        }
                      />
                    </label>
                    <label>
                      Đáp án giáo viên
                      <textarea
                        aria-label="Đáp án giáo viên"
                        value={t.answer}
                        onChange={(e) =>
                          setWorksheet({
                            ...worksheet,
                            tasks: worksheet.tasks.map((v, n) =>
                              n === i ? { ...v, answer: e.target.value } : v,
                            ),
                          })
                        }
                      />
                    </label>
                  </fieldset>
                ))}
                <p>☐ Em tự làm được ☐ Em cần hỗ trợ ☐ Em cần luyện tập thêm</p>
                <button disabled={busy} onClick={() => void exportWord()}>
                  Xuất Word để in
                </button>
              </>
            )}
          </section>
        ) : (
          <section className="teacher-card">
            <h2>Nhận xét học sinh</h2>
            <p>
              Họ tên chỉ ở máy này, không lưu lên máy chủ. AI nhận mã HS, mức đã
              chọn và minh chứng chọn sẵn. Không gửi nội dung dán từ Excel lên
              AI.
            </p>
            <fieldset disabled={busy}>
              <label>
                Loại đánh giá
                <select
                  aria-label="Loại đánh giá"
                  value={category}
                  onChange={(e) => changeCategory(e.target.value as Category)}
                >
                  {allowedCategories(context.grade).map((c) => (
                    <option key={c} value={c}>
                      {categoryLabels[c]}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                {context.grade <= 5
                  ? "Tiểu học · Điều 6,7 TT 27/2020: phân biệt môn học với phẩm chất, năng lực."
                  : "THCS · Điều 5,8,9 TT 22/2021: môn kết hợp điểm số chỉ góp ý thường xuyên; mức rèn luyện/học tập do giáo viên quyết định."}
              </p>
              <label>
                Dán một cột họ tên từ Excel (không dán dòng tiêu đề)
                <textarea
                  rows={3}
                  value={roster}
                  onChange={(e) => setRoster(e.target.value)}
                  placeholder="Nguyễn Minh An&#10;Trần Bảo Bình"
                />
              </label>
              <button
                onClick={() => {
                  try {
                    setStudents(parseRoster(roster, ""));
                    setRoster("");
                    setError("");
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                Tạo danh sách
              </button>
            </fieldset>
            {!!students.length && (
              <>
                <div className="teacher-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Học sinh</th>
                        <th>Mức đánh giá</th>
                        <th>Minh chứng</th>
                        <th>Nhận xét (sửa được)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((s) => (
                        <tr key={s.id}>
                          <td>
                            {s.id}
                            <br />
                            {s.name}
                          </td>
                          <td>
                            <select
                              disabled={busy}
                              aria-label={`Mức ${s.id}`}
                              value={s.level}
                              onChange={(e) =>
                                setStudents(
                                  students.map((v) =>
                                    v.id === s.id
                                      ? {
                                          ...v,
                                          level: e.target.value,
                                          comment: "",
                                        }
                                      : v,
                                  ),
                                )
                              }
                            >
                              <option value="">Chọn mức…</option>
                              {levels(context.grade, category).map((v) => (
                                <option key={v}>{v}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <select
                              disabled={busy}
                              aria-label={`Minh chứng ${s.id}`}
                              value={s.evidence}
                              onChange={(e) =>
                                setStudents(
                                  students.map((v) =>
                                    v.id === s.id
                                      ? {
                                          ...v,
                                          evidence: e.target
                                            .value as Student["evidence"],
                                          comment: "",
                                        }
                                      : v,
                                  ),
                                )
                              }
                            >
                              {evidenceOptions.map((v) => (
                                <option key={v}>{v}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <textarea
                              disabled={busy}
                              aria-label={`Nhận xét ${s.id}`}
                              value={s.comment}
                              onChange={(e) =>
                                setStudents(
                                  students.map((v) =>
                                    v.id === s.id
                                      ? { ...v, comment: e.target.value }
                                      : v,
                                  ),
                                )
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  className="teacher-primary"
                  disabled={busy}
                  onClick={() => void generate()}
                >
                  {busy ? "Đang gợi ý…" : "AI gợi ý nhận xét"}
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    download(
                      feedbackExcel(context, category, students),
                      "nhan-xet-hoc-sinh.xlsx",
                    )
                  }
                >
                  Xuất Excel
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    setStudents([]);
                    setRoster("");
                  }}
                >
                  Xóa danh sách khỏi màn hình
                </button>
              </>
            )}
          </section>
        )}
        {error && (
          <p role="alert" className="teacher-error">
            {error}
          </p>
        )}
        <footer>
          Nội dung hỗ trợ giáo viên, không tự đánh giá hay ký học bạ số. Căn cứ:
          TT 27/2020, TT 22/2021; thay đổi TT 89/2026 theo báo cáo được cung cấp
          ngày 10/12/2026. Giáo viên chịu trách nhiệm duyệt kết quả. Chuyển
          trang hoặc tải lại sẽ xóa danh sách học sinh.
        </footer>
      </main>
    </div>
  );
}
