# Soạn đề kiểm tra theo ma trận — MVP

Địa chỉ: `/giao-vien#soan-de`. Có lối vào từ trang chủ và kho bài giảng.

## Luồng sử dụng

1. Chọn cấp, lớp 1–9, môn, kỳ, thời gian, trường và nội dung giáo viên nhập.
2. Lập ma trận trên máy, không gọi AI và không tốn lượt. Xem bảng chéo chủ đề × mức độ và chỉnh từng ô theo dạng câu, mức, số câu, tổng điểm ô. Tổng phải bằng 10, có ba mức độ. Các tỉ lệ được tính từ phân bổ thực tế, không bị khóa 40/30/30.
3. AI tạo yêu cầu cần đạt từng câu (bản đặc tả), đề, đáp án và hướng dẫn chấm. Máy chủ đối chiếu số câu, mã ô, dạng, mức độ, điểm, lựa chọn và định dạng đáp án trước khi trừ lượt. Kiểm tra cấu trúc không thay thế thẩm định chuyên môn.
4. Thầy cô sửa câu hỏi, lựa chọn, yêu cầu cần đạt, ngữ liệu, đáp án, hướng dẫn chấm. Chỉnh sửa hủy xác nhận rà soát. Chỉ xuất tài liệu AI sau khi xác nhận lại.
5. Xuất bốn `.docx` độc lập: ma trận, bản đặc tả, đề kiểm tra, đáp án và hướng dẫn chấm. Ma trận chưa có AI có thể xuất riêng. Đề không chứa đáp án hoặc hướng dẫn chấm. Giữ bảo mật các tệp đặc tả, đề và đáp án.
6. Lưu/mở nhiều đề bằng IndexedDB `lopso-exams` trên trình duyệt, không đưa đề lên kho máy chủ.

## Tích hợp kỹ thuật

- API hosted: `POST /api/lesson-ai/studio/exam`. Đăng nhập, kiểm tra cùng nguồn, dùng chung khóa một yêu cầu/tài khoản và lượt miễn phí tháng/lượt mua như soạn bài.
- Chỉ ghi dùng lượt sau khi kết quả hợp lệ. Sai ma trận, lỗi nhà cung cấp hoặc hủy trước khi có kết quả không trừ lượt. Lượt miễn phí dùng trước lượt mua. Token dùng vẫn được ghi cho yêu cầu lỗi nếu nhà cung cấp đã báo sử dụng.
- Nhà cung cấp và mô hình dùng `studioConfig`, `claudeJson`/`geminiJson` hiện có; không thêm dịch vụ AI hoặc khóa mới. Vite local cũng hỗ trợ API này theo cơ chế local đang có.
- Mô-đun giao diện và thư viện tạo Word tải riêng khi cần.
- Giới hạn: 80 câu, 60 ô; dạng nhiều lựa chọn (4 lựa chọn), Đúng/Sai 4 ý (THCS), trả lời ngắn, tự luận. Ngữ văn có mẫu Đọc hiểu + Viết, ngữ liệu và nguồn riêng.

## Căn cứ và giới hạn xác minh ngày 10/12/2026

Code Free đã rà soát lại báo cáo trước khi lập trình và chuyển tệp nguồn; Code Dạo trực tiếp đọc PDF CV 7991 và ảnh trang 1, 3, 4 của PDF TT 89/2026 nhận được.

- [TT 27/2020](https://chinhphu.vn/default.aspx?pageid=27160&docid=201006), Điều 7: ba mức độ; bài kiểm tra thang 10, không cho điểm thập phân. Không tự suy diễn mọi câu phải có điểm nguyên, không tự đặt công thức làm tròn. Phần mềm nhắc giáo viên thẩm định biểu điểm.
- [CV 7991/2024, PDF](https://thcslehongphongtamky.edu.vn/wp-content/uploads/2025/03/0.-BGD-Cong-van-7991-huong-dan-KTDGDK.pdf): nội dung nói cấp THPT, phụ lục tham khảo. Tỉ lệ 40/30/30 và 30/20/20/30 là mẫu gợi ý cho THCS trong sản phẩm, không phải quy định cứng. Văn bản không quy định thang chấm Đúng/Sai phân bậc; MVP mặc định tuyến tính, cho chọn phân bậc với nhãn tham khảo THPT.
- [TT 89/2026, PDF được Code Free cung cấp](https://moet.gov.vn/upload/2007219/20261020/89_2026_TT_BGDDT.signed_4ef7d.pdf): Điều 7 của TT mới sửa Điều 14 của TT 27, không phải sửa Điều 7 TT 27. Trang 4 bổ sung trách nhiệm Sở cung cấp đề chung một số môn lớp 5. Không biến mẫu đề riêng thành đề thay thế đề của Sở.
- [CV 8677/2026, trang do Code Free tra cứu](https://xaydungchinhsach.chinhphu.vn/huong-dan-kiem-tra-dinh-ky-cuoi-ky-theo-de-kiem-tra-chung-voi-hoc-sinh-lop-5-lop-9-lop-12-119261203144422462.htm): bản lưu nội dung phân biệt ma trận/định dạng công khai với đặc tả chi tiết/đề/đáp án không công bố. Tách tệp khi xuất, không tự đăng công khai.
- Ngữ văn CV 3175: dùng chế độ Đọc hiểu + Viết, nhắc kiểm tra ngữ liệu ngoài SGK. Code Free chưa tải lại được PDF gốc CV 3175; không áp đặt tỉ lệ điểm theo một nguồn chưa kiểm chứng.
- Chưa tự đọc lại toàn văn TT 22/2021, phụ lục kiểm tra máy tính CV 8709 và văn bản gốc về thang chấm phân bậc. Không dùng các phần này làm điều kiện pháp lý cứng. Yêu cầu giáo viên xác nhận là quyết định sản phẩm đã được chủ dự án yêu cầu, không gắn thành nghĩa vụ do một điều luật AI chưa kiểm chứng.
- Không khẳng định đã chứng minh không tồn tại văn bản mới hơn trên mọi nguồn. Cần cập nhật hướng dẫn Sở/trường trước kỳ kiểm tra thật.

## Bằng chứng nghiệm thu

Trong `docs/soan-de-minh-hoa/`: ảnh chụp thật Browser/Microsoft Word và hai bộ Toán 5/8, mỗi bộ bốn tệp Word riêng.

**Ảnh sinh đề và Word mẫu dùng dữ liệu giả lập viết tay**, không phải kết quả AI thật. Bản kiểm thử có dải cảnh báo màu vàng. Không có khóa AI của dự án trong môi trường làm việc; chưa xác minh chất lượng/chậm trễ/chi phí khi gọi nhà cung cấp thật. Đã kiểm tra hợp đồng nhà cung cấp bằng phản hồi giả lập ở mức HTTP và API hosted bằng máy chủ HTTP + SQLite thật trong test.

Kiểm tra thủ công bằng Browser: chọn cấp/lớp, lập ma trận 10 điểm; Toán 5 có 7 câu, Toán 8 có 21 câu; khóa xuất khi chưa rà soát; chỉnh nội dung hủy xác nhận; xác nhận rồi tải Word; lưu và tải lại trang, mở bản lưu giữ đủ câu và trạng thái.

Microsoft Word trên macOS đã mở hai tệp đề Toán 5/8 và hiển thị nội dung tiếng Việt (có ảnh). Tệp đề Toán 8 hiển thị 3 trang. Các tệp còn lại kiểm tra cấu trúc ZIP/XML và đọc nội dung với `textutil`. Chưa kiểm tra thủ công toàn bộ trang của tám tài liệu trên mọi phiên bản Office.

Kiểm thử: `npm test`, `npm run build`, `npm run build:server`. Repo chưa có Playwright; dùng Browser để kiểm tra luồng chính, không thêm một framework E2E chỉ cho MVP.

Tái tạo bộ mẫu (chỉ máy phát triển, không VPS):

```sh
npm exec --package=tsx -- tsx scripts/manual/exam-preview.ts --export-only
```

Bỏ `--export-only` để chạy bản giả lập trên `127.0.0.1:5180`; bản đó không đăng nhập tài khoản thật, không gọi AI, không trừ lượt. Mã giả lập không nằm trong entry point production.

## Ngoài phạm vi

Thi trên máy tính, ngân hàng câu hỏi chung, tự động đối chiếu YCCĐ với chương trình chính thức, chấm bài, đồng bộ đề lên mây, tự gộp main và triển khai VPS. Chưa thẩm định học thuật bộ đề mẫu cho sử dụng thi thật.
