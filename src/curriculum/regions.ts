/** Book metadata may retain old titles; generated primary History/Geography content follows the amended program. */
export function historyRegionRule(subject: string, grade: number): string {
  return subject === "Lịch sử và Địa lí" && grade <= 5
    ? "Lịch sử và Địa lí tiểu học: dùng tên vùng theo Thông tư 17/2025/TT-BGDĐT: “trung du và miền núi phía Bắc”, “Bắc Trung Bộ và Nam Trung Bộ”. Không dùng “miền núi Bắc Bộ” hay “Duyên hải miền Trung” trong nội dung câu hỏi, nhiệm vụ, ngữ liệu, đáp án và hướng dẫn chấm, kể cả khi tên bài SGK đầu vào còn dùng tên cũ. Tên bài trong giao diện giữ nguyên để giáo viên tìm sách; nội dung được tạo phải theo chương trình đã sửa. Giữ tên chủ đề văn hoá “Lễ hội Cồng chiêng Tây Nguyên”, không coi Tây Nguyên là một mạch vùng độc lập. Bám YCCĐ đã chọn, không tự đưa nội dung vùng khác vào bài."
    : "";
}
