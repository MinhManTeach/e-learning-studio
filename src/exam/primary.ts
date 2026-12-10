import { historyRegionRule } from "../curriculum/regions";
import type { Cell, Matrix } from "./model";
export const primarySubjects = [
  "Toán",
  "Tiếng Việt",
  "Ngoại ngữ 1",
  "Tin học và Công nghệ",
  "Lịch sử và Địa lí",
  "Khoa học",
] as const;
export const examTerms = [
  "Giữa học kỳ I",
  "Cuối học kỳ I",
  "Giữa học kỳ II",
  "Cuối năm học",
];
export const isMidterm = (term: string) =>
  term === examTerms[0] || term === examTerms[2];
export function periodicTerms(grade: number) {
  return grade <= 3 ? [examTerms[1], examTerms[3]] : [...examTerms];
}
export function periodicSubjects(grade: number, term: string): string[] {
  if (grade < 1 || grade > 5 || !periodicTerms(grade).includes(term)) return [];
  if (isMidterm(term)) return ["Toán", "Tiếng Việt"];
  return primarySubjects.filter(
    (s) =>
      ["Toán", "Tiếng Việt"].includes(s) ||
      (grade >= 3 && ["Ngoại ngữ 1", "Tin học và Công nghệ"].includes(s)) ||
      grade >= 4,
  );
}
export const isReadingSubject = (subject: string) =>
  ["Ngữ văn", "Tiếng Việt"].includes(subject);
export const primaryVietnameseNote =
  "Mẫu Đọc hiểu + Viết trên thang 10 điểm để giáo viên điều chỉnh, không tự tính điểm tổng hợp môn Tiếng Việt. Đọc thành tiếng do giáo viên/nhà trường tổ chức riêng; đề chung lớp 5 chỉ gồm Đọc hiểu và Viết theo báo cáo CV 8677. Tỉ lệ mặc định không phải quy định cứng của Bộ.";
type Row = [string, Cell["kind"], Cell["level"], number, number];
export function primaryPreset(
  grade: number,
  subject: string,
  term: string,
): Matrix {
  const mathTopic =
    grade <= 2
      ? "Số và phép tính trong phạm vi đã học"
      : grade <= 4
        ? "Số tự nhiên; Phân số; Đo lường"
        : "Số thập phân; Đo lường; Hình học";
  const rows: Row[] =
    subject === "Tiếng Việt"
      ? [
          ["Đọc hiểu", "choice", "know", 4, 4],
          ["Đọc hiểu", "short", "understand", 2, 2],
          ["Viết", "essay", "understand", 1, 2],
          ["Viết", "essay", "apply", 1, 2],
        ]
      : subject === "Ngoại ngữ 1"
        ? [
            ["Listening", "choice", "know", 2, 2],
            ["Reading", "choice", "know", 2, 2],
            ["Reading", "short", "understand", 2, 2],
            ["Writing", "short", "understand", 2, 2],
            ["Writing", "essay", "apply", 1, 2],
          ]
        : subject === "Tin học và Công nghệ"
          ? [
              ["Tin học", "choice", "know", 2, 2],
              ["Tin học", "short", "understand", 1, 2],
              ["Tin học", "essay", "apply", 1, 1],
              ["Công nghệ", "choice", "know", 2, 2],
              ["Công nghệ", "short", "understand", 1, 2],
              ["Công nghệ", "essay", "apply", 1, 1],
            ]
          : subject === "Lịch sử và Địa lí"
            ? [
                ["Lịch sử", "choice", "know", 2, 2],
                ["Địa lí", "choice", "know", 2, 2],
                ["Lịch sử", "choice", "understand", 1, 1],
                ["Địa lí", "short", "understand", 1, 1],
                ["Lịch sử", "essay", "understand", 1, 2],
                ["Địa lí", "essay", "apply", 1, 2],
              ]
            : subject === "Khoa học"
              ? [
                  [
                    "Kiến thức khoa học theo bài đang dạy",
                    "choice",
                    "know",
                    4,
                    4,
                  ],
                  ["Giải thích hiện tượng", "choice", "understand", 2, 2],
                  ["Giải thích thí nghiệm", "essay", "understand", 1, 2],
                  ["Sức khỏe và môi trường", "essay", "apply", 1, 2],
                ]
              : [
                  [mathTopic, "choice", "know", 4, 4],
                  [mathTopic, "essay", "understand", 2, 4],
                  [mathTopic, "essay", "apply", 1, 2],
                ];
  return {
    grade,
    subject,
    term,
    minutes: subject === "Tiếng Việt" ? 60 : 40,
    school: "",
    department: "",
    topics: [...new Set(rows.map((r) => r[0]))].join("; "),
    scoring: "linear",
    cells: rows.map(([topic, kind, level, count, points], i) => ({
      id: `c${i + 1}`,
      topic,
      kind,
      level,
      count,
      points,
    })),
  };
}
/** Changing grade/term selects a legal subject and resets its template together. */
export function periodicSelection(
  m: Matrix,
  patch: Partial<Pick<Matrix, "grade" | "term" | "subject">>,
): Matrix {
  const grade = patch.grade ?? m.grade;
  const term = periodicTerms(grade).includes(patch.term ?? m.term)
    ? (patch.term ?? m.term)
    : examTerms[1];
  const requested = patch.subject ?? m.subject;
  const subject = periodicSubjects(grade, term).includes(requested)
    ? requested
    : "Toán";
  return primaryPreset(grade, subject, term);
}
export function subjectInstruction(m: Matrix): string {
  if (m.grade > 5) return "";
  const common =
    "Tiểu học: bám CTGDPT và bộ Kết nối tri thức với cuộc sống; không có toàn văn SGK, không bịa trang sách hoặc tự nhận đã đối chiếu SGK. Giáo viên phải duyệt đề. Ba mức M1/M2/M3; thang điểm toàn bài 10, không cho điểm tổng thập phân và không tự đặt công thức làm tròn. Tỉ lệ mẫu chỉ tham khảo, không phải tỉ lệ Bộ bắt buộc.";
  if (m.subject === "Tiếng Việt")
    return (
      common +
      " Tiếng Việt: tạo ngữ liệu đọc hiểu MỚI ngoài SGK, điền reading và readingSource ghi rõ do AI tạo. Các câu Đọc hiểu bám ngữ liệu; các câu Viết là nhiệm vụ viết riêng, phù hợp lớp (lớp 1–2 câu ngắn/chính tả; lớp 3 đoạn ngắn; lớp 4–5 đoạn/bài). Không tạo bài đọc thành tiếng; ghi chú nhà trường tổ chức riêng. " +
      primaryVietnameseNote
    );
  if (m.subject === "Ngoại ngữ 1")
    return (
      common +
      " English: all student-facing prompts, options, reading passages, listeningScript and answers MUST be in English at the selected primary grade level. Rubrics and marking guidance MUST be in Vietnamese. Fill reading and readingSource for the reading section (new AI-created text), and listeningScript with a NEW teacher-read listening script matched to the Listening questions. No audio file is generated; teacher administers Listening and Speaking, Speaking separately. Do not include answers in student-facing scripts. For other subjects listeningScript is empty or omitted."
    );
  if (m.subject === "Tin học và Công nghệ")
    return (
      common +
      " Đây là MỘT môn có HAI phần Tin học và Công nghệ. Bám phần ở topic mỗi ô; mỗi prompt bắt đầu bằng [Tin học] hoặc [Công nghệ] tương ứng; đáp án và hướng dẫn chấm ghi đúng phần. Không đánh đồng hai phân môn; nêu điều kiện thiết bị và cách GV kiểm tra nếu có nhiệm vụ thực hành."
    );
  return common + " " + historyRegionRule(m.subject, m.grade);
}
