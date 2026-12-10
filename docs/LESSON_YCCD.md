# Gắn yêu cầu cần đạt vào bài giảng

## Luồng dùng

1. Vào **Giáo viên → Soạn bài → Bài giảng e-learning**, tạo bài thủ công hoặc mở bài từ PowerPoint/giáo án đã nhập.
2. Trong trình soạn, bấm **Yêu cầu cần đạt**. Chọn môn, lớp 1–9 và bài/chủ đề. Với Toán, chọn chủ đề chương trình để xem các gợi ý có nguồn và trang PDF.
3. Tick các YCCĐ phù hợp, bỏ tick phần không dạy; sửa hoặc nhập thêm ở ô **YCCĐ đã chọn / tự chỉnh sửa**, mỗi dòng một yêu cầu. Môn khác hoặc bài ngoài danh mục nhập trực tiếp ở ô này. Khi đổi môn/lớp, lựa chọn tạm trong cửa sổ được xóa; **Hủy** không đổi bài đã có.
4. Bấm **Áp dụng YCCĐ**, rồi **Lưu bài**. Môn/lớp/chủ đề và YCCĐ nằm trong dữ liệu bài giảng, cùng lịch sử hoàn tác. Một trang **Yêu cầu cần đạt** được tạo sau trang mở đầu hoặc cập nhật nếu đã có. Các trang mục tiêu nhập từ giáo án vẫn được giữ.
5. Khi bấm **AI thiết kế bài giảng**, giao diện cho xem danh sách YCCĐ đang dùng; máy chủ nhận nguyên các yêu cầu đã sửa cùng môn/lớp/chủ đề và yêu cầu AI bám phạm vi đó khi tạo lời giảng, hoạt động, câu hỏi. Giáo viên tiếp tục rà soát trước khi áp dụng đề xuất AI.
6. Xuất SCORM 1.2 hoặc SCORM 2004: bài xuất có trang YCCĐ. Bài cũ đã có `objectives.curriculumOutcomes` cũng được bảo đảm có trang này khi xuất.
7. Có thể bấm **Áp dụng và mở soạn đề**: mở bản nháp mới đúng môn/lớp/chủ đề, mang nguyên YCCĐ sang; giáo viên sửa ma trận rồi mới gọi AI. Không ghi đè các đề đã lưu và không tự dùng lượt AI. Nếu trình duyệt chặn cửa sổ mới, cho phép mở cửa sổ cho trang này rồi thử lại.

## Dữ liệu và nguồn

Tính năng soạn đề trước đây chỉ nhận nội dung giáo viên nhập, chưa có danh mục YCCĐ để tái sử dụng. PR bổ sung `src/curriculum/math2018.json`: **39 chủ đề, 98 YCCĐ trích chọn**, trải đủ **Toán lớp 1–9**. Danh mục này chưa phải toàn bộ yêu cầu của chương trình và không ánh xạ bài theo từng bộ SGK; UI nói rõ phạm vi này. Các môn khác hỗ trợ nhập thủ công, không hiển thị gợi ý chưa kiểm chứng.

- Văn bản: **Chương trình giáo dục phổ thông môn Toán**, ban hành kèm **Thông tư 32/2018/TT-BGDĐT ngày 26/12/2018** của Bộ GD&ĐT.
- [Bản PDF tại Trường Đại học Quy Nhơn](https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/3.%20CT_Toan.pdf), 123 trang; truy cập ngày **10/12/2026**.
- Mỗi chủ đề trong JSON ghi trang nguồn riêng; các trích chọn nằm ở trang 21–77. Chỉ chuẩn hóa khoảng trắng khi đối chiếu, không diễn giải lại nội dung gợi ý.
- SHA-256 của PDF: `f35d34ff84da2ca3f9ab72d5d67482ada414684b611deea98c4b329801b661ab`.
- Kiểm tra lại bằng `python scripts/manual/check-yccd-source.py /path/to/ct-toan-2018.pdf` (cần PyMuPDF). Kết quả thực tế:

```text
39 topics, 98 outcomes verified against their cited pages; source SHA-256 matched
```

Giáo viên phải đối chiếu kế hoạch dạy học và văn bản áp dụng trước khi dùng; nội dung họ tự sửa không được gắn nhãn là trích nguyên văn. Nguồn trong bài lưu là nguồn tham khảo cho gợi ý, không phải chứng nhận thẩm định bài giảng.

## Cách hoạt động

- Giữ trường `objectives.curriculumOutcomes` đã có; bổ sung các trường tùy chọn `curriculumPageId` và `curriculumSource` để bài cũ vẫn đọc được.
- Trang YCCĐ có mã riêng, cập nhật không tạo trùng; chỉnh nội dung trang cập nhật lại danh sách; xóa trang này xóa cả danh sách và có thể hoàn tác. Sửa YCCĐ trong bảng Thông tin bài giảng cũng đồng bộ trang.
- Export đồng bộ trang YCCĐ trước khi tạo bản cho học sinh, rồi vẫn bỏ các ghi chú riêng và trích đoạn nguồn của giáo viên như trước.
- Request AI gửi YCCĐ như dữ liệu môn học, không phải chỉ thị hệ thống. JSON schema trả về của thiết kế bài dùng lược đồ hiện có, không có `maxItems`, `minItems > 1`, `minLength`, `maxLength`, `minimum`, `maximum`; kiểm tra test ở request Claude thực tế bằng transport giả lập. Các giới hạn nội dung vẫn kiểm tra phía ứng dụng.
- Chuyển sang đề dùng mã ngẫu nhiên trong URL và dữ liệu một lần trên cùng trình duyệt, hết hạn sau 1 giờ; nội dung bài không nằm trong URL. Tính năng mới không tự gọi AI hoặc trừ lượt.

## Kiểm chứng

- Test mới bao phủ chọn/sửa/hủy, môn chưa có danh mục, lớp/chủ đề, lưu JSON, cập nhật/xóa/hoàn tác trang, bảo toàn các trang mục tiêu thủ công, trường tham chiếu cũ không được xóa trang nội dung, truyền request AI/Claude và schema, chuyển đề một lần/hết hạn, xuất cả SCORM 1.2 lẫn 2004.
- Browser thực tế: tạo bài Toán 5, tick yêu cầu cộng/trừ số thập phân và thêm một yêu cầu vận dụng; lưu rồi mở ở cửa sổ khác vẫn còn đúng hai câu. Mở soạn đề giữ nguyên hai câu và lớp/chủ đề. Cửa sổ chọn ở viewport 390 × 700 nằm trong màn hình và cuộn được.
- Tạo hai ZIP với trình phát production thật bằng `npx tsx scripts/manual/yccd-sample.ts /absolute/output/folder`. Giải nén SCORM 1.2, mở `index.html` qua máy chủ phát triển, chuyển đến trang YCCĐ và xác nhận nội dung hiển thị khớp cả `objectives.curriculumOutcomes` lẫn dữ liệu trang xuất.
- Các tên bài và câu vận dụng trong mẫu là dữ liệu minh họa. Mẫu dùng một câu YCCĐ trích nguồn và một câu giáo viên tự sửa.
- Chưa gọi AI trả phí bằng tài khoản thật, chưa kiểm chứng chất lượng sư phạm của câu trả lời AI thật, chưa nhập ZIP vào LMS thật, chưa thử trên điện thoại vật lý. Chưa triển khai VPS, chưa gộp main.

## Ảnh kiểm chứng

![Chọn môn, lớp, chủ đề và YCCĐ có nguồn](screenshots/yccd/chon-yccd-toan5.png)
![Sửa YCCĐ trước khi áp dụng](screenshots/yccd/sua-yccd.png)
![Trang YCCĐ trong bài xuất SCORM](screenshots/yccd/bai-xuat-scorm-yccd.png)
![Giữ YCCĐ khi chuyển sang soạn đề](screenshots/yccd/chuyen-sang-soan-de.png)
![Cửa sổ chọn trên màn hình 390 px](screenshots/yccd/chon-yccd-mobile.png)

## Kết quả lệnh cuối

Cả ba lệnh kết thúc mã 0:

```text
$ npx vitest run --maxWorkers=2
 Test Files  110 passed (110)
      Tests  984 passed | 1 skipped (985)
$ npm run build
✓ built in 4.79s
$ npm run build:server
✓ built in 293ms
```

Lượt chạy đầu không giới hạn worker gặp hai test cũ timeout 5 giây (`tro-choi`, `phase2b-workflow`) trong lúc máy chạy đồng thời nhiều tác vụ. Sau khi giới hạn 2 worker, toàn bộ test đạt; không tăng timeout hoặc sửa hai test này. Build vẫn có cảnh báo chú thích thư viện zod và chunk >500 kB, không làm build thất bại. Bộ kiểm tra riêng YCCĐ cuối có 11 test đạt.

## Cập nhật Kết nối tri thức (10/12/2026)

Danh mục `src/curriculum/knnt.json` chép tên và thứ tự 485 bài Toán lớp 1–9 từ mục 4 báo cáo Code Free được giao kèm ngày 10/12/2026. Không tra cứu độc lập trong lượt cập nhật này. Nguồn mục lục: https://hanhtrangso.nxbgd.vn/ và nguồn tham khảo được báo cáo dẫn. Mọi mục chỉ xác minh qua nguồn tham khảo và cụm lớp 3 bài 39–40, lớp 4 bài 16, 28–30 giữ `needsReview=true`, hiện “cần đối chiếu”.

Giáo viên chọn tên bài Kết nối tri thức rồi chọn chủ đề YCCĐ phù hợp và tick/sửa từng yêu cầu. Đây là ánh xạ do giáo viên xác nhận, chưa có ánh xạ tự động được thẩm định giữa từng bài và YCCĐ; không gán toàn bộ chủ đề chương trình cho một bài SGK. Danh mục 98 YCCĐ và trang dẫn CTGDPT giữ nguyên nguồn, tách khỏi tên bài SGK.

Theo báo cáo được cung cấp: QĐ 3588/QĐ-BGDĐT ngày 26/12/2025, áp dụng thống nhất bộ Kết nối tri thức từ năm học 2026–2027. Link báo cáo dẫn: https://xaydungchinhsach.chinhphu.vn/quyet-dinh-so-3588-qd-bgddt-ve-bo-sach-giao-khoa-giao-duc-pho-thong-su-dung-thong-nhat-toan-quoc-119251227145448874.htm . Chưa kiểm tra độc lập toàn văn hoặc số điều của quyết định trong lượt này.
