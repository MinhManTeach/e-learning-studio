# Khóa đầu ra AI vào YCCĐ giáo viên chọn

## Sửa câu YCCĐ TT17

Theo yêu cầu sửa ngày 10/12/2026, 22 dòng YCCD-484–505 được tách tiền tố chủ đề khỏi `yccd_nguyen_van` trong CSV nguồn và JSON. Phần sau dấu hai chấm giữ nguyên, chủ đề chuyển sang `mach_noi_dung` dạng `Bắc Trung Bộ và Nam Trung Bộ · Cố đô Huế` (hoặc Thiên nhiên; Dân cư, hoạt động sản xuất và một số nét văn hoá; Phố cổ Hội An; Lễ hội Cồng Chiêng Tây Nguyên).

Ví dụ YCCD-496 hiện đúng chuỗi: “Xác định được vị trí địa lí của cố đô Huế trên bản đồ hoặc lược đồ.” Mọi dòng ngoài 22 dòng này và mọi trường nguồn giữ nguyên. Tổng vẫn 477 dòng; ánh xạ bài không đổi. SHA-256 của CSV hiện tại được cập nhật trong `primary-subjects/source-sha256.json`.

Đây là sửa lỗi ghép nhãn trong tệp bàn giao theo chỉ dẫn Code Chúa, không phải kết quả đọc PDF mới trong lượt này.

## Schema và kiểm tra đầu ra

- Soạn đề: nếu `curriculumOutcomes` không rỗng, `questions[].requirement` là enum đúng các chuỗi giáo viên đã chọn (loại trùng giá trị). Nếu không có hoặc danh sách rỗng, giữ string tự do như trước, bao gồm môn Toán.
- Phiếu học tập: `tasks[].outcome` là enum đúng `context.outcomes`. Điều kiện mỗi YCCĐ có ít nhất một nhiệm vụ vẫn được kiểm tra. Phiếu vẫn yêu cầu giáo viên có YCCĐ đầu vào như trước; không đổi quy tắc này.
- Claude và Gemini nhận cùng schema được tạo theo yêu cầu; `wireSchema` vẫn loại các từ khóa hạn chế chiều dài/khoảng không được Claude hỗ trợ. Enum được giữ nguyên.
- Kiểm tra sau phản hồi từ chối câu/nhiệm vụ ngoài danh sách bằng mã `AI_OUTCOME_MISMATCH`. Không tự ghép gần đúng, không thay câu sai bằng câu giáo viên chọn. Giao diện hiển thị lỗi rõ: AI trả yêu cầu ngoài danh sách, nội dung bị từ chối, cần tạo lại.
- Giữ nguyên chuỗi YCCĐ hợp lệ trong dữ liệu đề, kể cả ký hiệu như `x^2`; bước chuẩn hóa ký hiệu toán không được làm đổi văn bản yêu cầu đã chọn.
- Máy chủ chỉ trừ lượt sau khi kiểm tra đầu ra thành công. Test HTTP xác nhận phản hồi lệch danh sách trả lỗi và giữ nguyên lượt.

## Kiểm chứng

Test mô phỏng cả hai nhà cung cấp xác nhận schema enum của đề/phiếu thực sự được gửi, đầu ra ngoài danh sách bị từ chối, schema rỗng giữ hành vi cũ và các từ khóa Claude không nhận đã bị loại. Có kiểm tra nguyên văn YCCD-496 và cả 22 dòng không còn tiền tố chủ đề.

Code Chúa báo đã gọi AI thật trước sửa với bốn môn và tìm ra hai lỗi này. Lượt sửa hiện tại chưa gọi AI thật lại; không coi các test transport mô phỏng là xác minh AI thật sau sửa. Không gộp main hoặc triển khai.

Kết quả cuối, cả ba lệnh exit 0:

```
$ npx vitest run --maxWorkers=2
 Test Files  117 passed (117)
      Tests  1022 passed | 1 skipped (1023)

$ npm run build
✓ built in 5.17s

$ npm run build:server
✓ built in 292ms
```

Build còn cảnh báo chunk lớn của ứng dụng. Không thêm khóa hoặc dùng dữ liệu học sinh thật trong kiểm tra.
