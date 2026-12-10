// Handwritten demo data, never a live AI response. Used for repeatable tests and Word samples.
import {
  preset,
  validateAnswer,
  type ExamDraft,
  type ExamAnswer,
} from "../../src/exam/model";
export function sampleExam(grade = 5): ExamDraft {
  const matrix = preset(grade);
  matrix.school = "TRƯỜNG MẪU LỚP SỐ";
  matrix.department = "BỘ ĐỀ MINH HỌA · DỮ LIỆU GIẢ LẬP";
  const questions: ExamAnswer["questions"] = [];
  for (const cell of matrix.cells)
    for (let i = 0; i < cell.count; i++) {
      const id = questions.length + 1;
      const q = {
        id,
        cellId: cell.id,
        kind: cell.kind,
        level: cell.level,
        points: cell.points / cell.count,
        requirement:
          grade <= 5
            ? "Thực hiện phép tính với số thập phân và giải bài toán thực tế."
            : "Nhận biết và vận dụng hằng đẳng thức, phép tính đa thức.",
        prompt: "",
        options: [] as string[],
        answer: "",
        rubric: "",
      };
      if (grade <= 5) {
        if (cell.kind === "choice") {
          const n = i + 2;
          q.prompt = `Kết quả của ${n},5 + 1,2 là bao nhiêu?`;
          q.options = [`${n + 1},7`, `${n + 1},3`, `${n},7`, `${n + 2},7`];
          q.answer = "A";
          q.rubric = `${n},5 + 1,2 = ${n + 1},7. Chọn A được 1 điểm.`;
        } else if (cell.level === "understand") {
          const n = i + 3;
          q.prompt = `Tính ${n},5 × 2 và ${n},5 : 5.`;
          q.answer = `${n * 2 + 1}; ${(n + 0.5) / 5}`;
          q.rubric = `Đặt tính và tính ${n},5 × 2 = ${n * 2 + 1}: 1 điểm. Tính ${n},5 : 5 = ${(n + 0.5) / 5}: 1 điểm.`;
        } else {
          q.prompt =
            "Một cửa hàng có 12,5 kg gạo. Buổi sáng bán 3,5 kg, buổi chiều bán số gạo gấp đôi buổi sáng. Hỏi cửa hàng còn bao nhiêu ki-lô-gam gạo?";
          q.answer = "2 kg";
          q.rubric =
            "Buổi chiều bán: 3,5 × 2 = 7 kg (1 điểm). Còn lại: 12,5 − 3,5 − 7 = 2 kg (1 điểm).";
        }
      } else {
        if (cell.kind === "choice") {
          const n = cell.level === "know" ? i + 1 : i + 9;
          q.prompt = `Hệ số của x trong khai triển (x + ${n})² là bao nhiêu?`;
          q.options = [
            String(2 * n),
            String(n),
            String(2 * n + 2),
            String(2 * n + 1),
          ];
          q.answer = "A";
          q.rubric = `(x + ${n})² = x² + ${2 * n}x + ${n * n}. Chọn A: 0,25 điểm.`;
        } else if (cell.kind === "trueFalse") {
          const n = cell.level === "know" ? 2 : 3;
          q.prompt = `Xét biểu thức P = (x + ${n})². Đánh dấu Đúng hoặc Sai cho từng ý.`;
          q.options = [
            `P = x² + ${2 * n}x + ${n * n}`,
            `Khi x = 0 thì P = ${n}`,
            `Hệ số của x là ${2 * n}`,
            `P = x² + ${n * n}`,
          ];
          q.answer = "ĐSĐS";
          q.rubric =
            "a đúng theo bình phương một tổng; b sai vì P(0) bằng bình phương số hạng tự do; c đúng; d sai vì thiếu số hạng giữa. Mỗi ý đúng: 0,25 điểm.";
        } else if (cell.kind === "short") {
          const n = i + (cell.level === "know" ? 2 : 4);
          q.prompt = `Với x = ${n}, tính giá trị x² − 2x + 1.`;
          q.answer = String((n - 1) ** 2);
          q.rubric = `Thay x = ${n}, được (${n} − 1)² = ${(n - 1) ** 2}. Đáp án đúng: 0,5 điểm.`;
        } else {
          const n = i + 2;
          q.prompt = `Một hình vuông có cạnh (x + ${n}) cm, với x > 0. Viết đa thức biểu thị diện tích và tìm x khi diện tích bằng ${(n + 3) ** 2} cm².`;
          q.answer = `S = x² + ${2 * n}x + ${n * n}; x = 3.`;
          q.rubric = `Viết S = (x + ${n})² = x² + ${2 * n}x + ${n * n} (0,5 điểm). Vì cạnh dương, x + ${n} = ${n + 3}, suy ra x = 3 (0,5 điểm).`;
        }
      }
      questions.push(q);
    }
  const answer = validateAnswer(matrix, {
    questions,
    reading: "",
    readingSource: "",
  });
  return {
    id: `sample-math-${grade}`,
    updatedAt: "2026-12-10T03:15:00.000Z",
    matrix,
    answer,
    reviewed: true,
  };
}
