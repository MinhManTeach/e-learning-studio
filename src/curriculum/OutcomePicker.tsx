import { useState } from "react";
import { outcomeSelection } from "./verbatim";
export function OutcomePicker({
  subject,
  grade,
  topic,
  selected,
  onChange,
  disabled = false,
}: {
  subject: string;
  grade: number;
  topic: string;
  selected: string[];
  onChange: (values: string[]) => void;
  disabled?: boolean;
}) {
  const [showAll, setShowAll] = useState(false);
  const result = outcomeSelection(subject, grade, topic, showAll);
  if (!result.available.length) return null;
  return (
    <fieldset disabled={disabled} className="outcome-picker">
      <legend>
        Chọn yêu cầu cần đạt — {subject} lớp {grade}
      </legend>
      <p>
        {["Tiếng Việt", "Ngoại ngữ 1"].includes(subject)
          ? "Chương trình quy định theo lớp, không theo từng bài. Chọn yêu cầu phù hợp từ các mạch bên dưới."
          : result.mapped
            ? "Gợi ý theo bảng ánh xạ bài học được bàn giao. Giáo viên chọn và điều chỉnh phạm vi trước khi dùng."
            : "Bài ôn tập, chưa chọn bài hoặc chưa có ánh xạ: chọn từ toàn bộ YCCĐ của môn trong lớp."}
      </p>
      {result.mapped && (
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input
            style={{ width: "auto", margin: 0 }}
            type="checkbox"
            checked={showAll}
            onChange={(e) => setShowAll(e.target.checked)}
          />{" "}
          Xem toàn bộ YCCĐ của môn trong lớp
        </label>
      )}
      <div style={{ maxHeight: 420, overflowY: "auto" }}>
        {result.groups.map(([name, rows]) => (
          <section key={name}>
            <h3>{name}</h3>
            {rows.map((o) => (
              <div key={o.id} style={{ marginBottom: 14 }}>
                <label
                  style={{ display: "flex", alignItems: "flex-start", gap: 8 }}
                >
                  <input
                    style={{ width: "auto", flexShrink: 0 }}
                    type="checkbox"
                    aria-label={o.id}
                    checked={selected.includes(o.yccd_nguyen_van)}
                    onChange={(e) =>
                      onChange(
                        e.target.checked
                          ? [...new Set([...selected, o.yccd_nguyen_van])]
                          : selected.filter((v) => v !== o.yccd_nguyen_van),
                      )
                    }
                  />
                  <span>{o.yccd_nguyen_van}</span>
                </label>
                <small>
                  {o.id} ·{" "}
                  <a href={o.link} target="_blank" rel="noreferrer">
                    {o.file_nguon}, tr. {o.trang}
                  </a>
                  {o.needsReview
                    ? " · " + (o.sua_doi || "cần đối chiếu")
                    : o.sua_doi
                      ? " · Sửa theo TT17/2025"
                      : ""}
                </small>
              </div>
            ))}
          </section>
        ))}
      </div>
    </fieldset>
  );
}
