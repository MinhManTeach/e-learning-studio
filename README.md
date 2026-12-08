# E-Learning Studio — Phase 2A

> **Làm tiếp dự án lopso.vn?** Đọc [docs/LOPSO_HIEN_TRANG.md](docs/LOPSO_HIEN_TRANG.md) trước: các trang đang có, máy chủ, VPS và cách cập nhật.

Ứng dụng biên soạn bài giảng cho giáo viên bằng React, TypeScript và Vite. Schema hiện tại: **2.2**.

## Chạy tại máy

Yêu cầu Node.js 22.12+ hoặc 24 LTS và npm.

```powershell
npm install
npm run dev
npm test
npm run build
```

Mở địa chỉ Vite in ra, mặc định http://127.0.0.1:5173. Giữ tiến trình Vite khi sử dụng.

## Cách dùng

Luồng chính: **Dán nội dung kế hoạch** hoặc **Nhập tệp kế hoạch** → phân tích cục bộ → giáo viên sửa/đối chiếu nguồn → đánh dấu đã kiểm tra → xác nhận. TXT UTF-8 và DOCX được hỗ trợ (dưới 2 MB, tối đa 200.000 ký tự sau khi đọc); PDF hiển thị “Sắp hỗ trợ”. DOCX giữ đoạn, heading, đánh số và bảng; bản chữ chỉ dùng để đối chiếu, không thay cấu trúc bảng khi phân tích. Không gọi dịch vụ AI, không tự tạo slide ở Phase 2A. Các bước tiến độ phản ánh xử lý thực tế, có thể hoàn tất rất nhanh.

Với DOCX, các cột GV/HS, mục tiêu/nội dung/sản phẩm/tổ chức thực hiện được giữ riêng theo ngữ cảnh. Nội dung chưa rõ hoặc ô gộp mơ hồ xuất hiện ở **Cần thầy/cô kiểm tra**: chọn “Đây là nội dung gì?” rồi chuyển nhóm. Có nút thêm/xóa ý và hoạt động. Chế độ phát triển có **Kiểm tra phân tích tài liệu** để xem cấu trúc nguồn, phân loại, trường đích và tín hiệu tính điểm. Điểm quy tắc không phải xác suất nội dung đúng.

Bản phân tích và chỉnh sửa chỉ giữ trong phiên hiện tại; quay lại dashboard/editor không làm mất bản nháp, nhưng tải lại trang sẽ xóa bản nháp phân tích. Không lưu văn bản nguồn vào bài giảng. Trường thiếu giữ trống, số tiết không tự đổi thành phút; cảnh báo không ngăn xác nhận. Phân tích lại bản đã sửa cần xác nhận thay thế.

Luồng biên soạn thủ công Phase 1:

1. Chọn **Tạo bài thủ công**, hoặc **Xem bài mẫu** để khám phá bài 14 trang với tình huống và 10 câu hỏi. Mẫu cố ý có lớp chương trình 4 và lớp học sinh 5 để kiểm tra cảnh báo.
2. **Thông tin bài giảng** cho phép sửa metadata, mục tiêu, giao diện và điều kiện hoàn thành. Hai trường lớp độc lập; cảnh báo chỉ gợi ý, không sửa dữ liệu.
3. **Thêm trang** có tám loại: mở đầu, mục tiêu, nội dung, khởi động, tình huống, trắc nghiệm, tổng kết, hoàn thành. Chọn trang bên trái để sửa thuộc tính ở bên phải.
4. Mở **Bố cục & giai đoạn**, **Hình ảnh minh họa**, **Lời thuyết minh & ghi chú**, **Khả năng tiếp cận** khi cần. Chọn **Không dùng ảnh** để nội dung giãn hết chiều rộng. Ảnh HTTP(S) cần kết nối tới nguồn; ảnh không tải được có thông báo thay thế.
5. **Nhân bản**, **Lên**, **Xuống**, **Xóa** thao tác trên trang; xóa cần xác nhận. Cảnh báo mật độ không xóa hoặc viết lại nội dung.
6. Tự động lưu sau 900 ms ngừng nhập. Dùng **Lưu bài** hoặc Ctrl+S để lưu ngay, chờ **Đã lưu** trước khi đóng trang. Bài lưu trong IndexedDB của đúng trình duyệt và địa chỉ/port; localStorage là dự phòng. Xóa dữ liệu trình duyệt sẽ mất bài lưu.
7. **Xem trước** có điều hướng, tiến độ, giọng đọc, hoạt động, chấm quiz và hoàn thành. Phím ← → chuyển trang khi không tập trung vào điều khiển. **Bắt đầu lại xem trước** tạo phiên học mới; đáp án và tiến độ không lưu vào bài giảng. Giọng tiếng Việt tùy thiết bị.
8. **Xuất JSON** hiển thị dữ liệu bài đang sửa để sao chép, cùng nút tải tệp. **Mở tệp bài giảng** nhận JSON 2.2 và các bản cũ được hỗ trợ, tối đa 10 MB. Nếu ID đã tồn tại, ứng dụng hỏi trước khi thay thế, giữ nguyên ID/timestamps trong tệp. Hủy sẽ giữ bài hiện có.

## Kiến trúc

- `src/model`: Zod 2.2, các reader/migration cũ được đóng băng, cảnh báo và JSON.
- `src/slides`: registry duy nhất, factories và danh sách loại tương lai.
- `src/editor`: reducer bất biến và các bảng thuộc tính theo loại trang.
- `src/renderers`: renderer/layout dùng chung giữa editor và preview.
- `src/player`: phiên học độc lập, điểm có trọng số, tiến độ, điều kiện hoàn thành; giữ ranh giới `LmsAdapter`.
- `src/fixtures`, `examples/lesson-2.2.json`: bài mẫu phát triển.
- `src/storage`: IndexedDB/localStorage với validation khi đọc/ghi.
- `src/import`: document riêng, analyzer xác định bằng quy tắc, provenance, review; chỉ khai báo ranh giới blueprint/generation cho giai đoạn sau.
- `reference`: nguyên trạng tài liệu người dùng, không đưa vào runtime.

**The current edited canonical LessonProject is the single source of truth for export.** Export không chạy lại AI hoặc dựng lại bài từ tài liệu nguồn.

Không render HTML do giáo viên nhập. Không dùng backend, CDN/font mạng hoặc AI API. Media Library, thu âm, AI, SCORM/HTML5 ZIP và chứng nhận để các phase sau.

Xem `SCHEMA_2_2.md` và `PHASE_1_CHECKPOINT.md`. `SCHEMA_2_1.md` và `PHASE_0_CHECKPOINT.md` được giữ làm hồ sơ lịch sử.

Phase 2A: xem `PHASE_2A_ARCHITECTURE.md`, checkpoint gốc `PHASE_2A_CHECKPOINT.md` và corrective pass `PHASE_2A_FIX_CHECKPOINT.md`. Đối chiếu tệp thật: `DOCX_ACCEPTANCE_REPORT.md`.

Chẩn đoán cục bộ (không gửi dữ liệu ra ngoài):

```powershell
node scripts/diagnose-lesson.mjs "C:\duong-dan\giao-an.docx"
```

Kết quả gồm hash tệp, raw text, blocks, analysis và classification trong `test-results/docx/` (không đưa vào Git).
## Phase 2A.2 analyzer status

Analysis now goes through an AI-first provider service with validated structured input/output and a local fallback. **Real AI is not connected yet.** The production UI honestly displays `AI chưa được kết nối` and uses local analysis. No API keys, secret persistence or AI network calls were added. Review begins with detected content counts, marks medium confidence and collapses unresolved details. See `PHASE_2A_2_CHECKPOINT.md` for architecture and verification; lesson generation remains outside this phase.
