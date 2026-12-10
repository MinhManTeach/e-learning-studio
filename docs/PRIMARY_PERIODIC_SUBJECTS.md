# Mở rộng các môn kiểm tra định kỳ tiểu học

> Cập nhật tiếp: đã nạp 477 YCCĐ sau sửa TT17/2025 và ánh xạ bài học. Xem [báo cáo nạp nguyên văn](VERBATIM_YCCD_IMPORT.md). Các đoạn mô tả trạng thái “chưa nạp” bên dưới là trạng thái ban đầu của PR, được thay bởi báo cáo cập nhật này.

## Bảng môn theo lớp và kỳ đã cài

| Lớp | Giữa HK I và giữa HK II | Cuối HK I và cuối năm học |
|---|---|---|
| 1–2 | Không có kỳ kiểm tra định kỳ giữa kỳ | Toán; Tiếng Việt |
| 3 | Không có kỳ kiểm tra định kỳ giữa kỳ | Toán; Tiếng Việt; Ngoại ngữ 1 (Tiếng Anh); Tin học và Công nghệ |
| 4–5 | Toán; Tiếng Việt | Toán; Tiếng Việt; Ngoại ngữ 1 (Tiếng Anh); Tin học và Công nghệ; Lịch sử và Địa lí; Khoa học |

Tin học và Công nghệ là **một môn**, không tách thành hai lựa chọn. Khi đổi lớp/kỳ, giao diện chọn lại môn hợp lệ và mẫu ma trận cùng lúc; nội dung đề AI cũ bị hủy để tránh dùng nhầm. Máy chủ cũng kiểm tra bảng này, không chỉ ẩn lựa chọn trong giao diện. THCS giữ danh sách và mẫu hiện có.

## Mẫu ma trận (tham khảo, giáo viên sửa được)

Tất cả mẫu ban đầu dùng tổng 10 điểm, Mức 1/2/3 lần lượt 4/4/2 điểm. Đây là lựa chọn triển khai dựa trên khoảng khuyến nghị của báo cáo, **không phải tỉ lệ Bộ quy định cứng**. Không tự tính điểm tổng kết hoặc áp dụng công thức làm tròn.

| Môn | Mẫu ban đầu |
|---|---|
| Toán | 4 câu nhiều lựa chọn M1 (4đ); 2 tự luận M2 (4đ); 1 tự luận M3 (2đ). Nội dung số và phép tính thay đổi theo khối. |
| Tiếng Việt | Đọc hiểu: 4 nhiều lựa chọn M1 (4đ), 2 trả lời ngắn M2 (2đ). Viết: 1 tự luận M2 (2đ), 1 tự luận M3 (2đ). |
| Ngoại ngữ 1 | Listening M1 (2đ); Reading M1+M2 (4đ); Writing M2+M3 (4đ). Speaking tổ chức riêng. |
| Tin học và Công nghệ | Hai phần Tin học và Công nghệ, mỗi phần 5đ: M1 2đ, M2 2đ, M3 1đ. Tên phần hiện ở từng câu và đáp án Word. |
| Lịch sử và Địa lí | Mỗi phần 5đ; toàn đề 6đ nhiều lựa chọn/trả lời ngắn và 4đ tự luận. |
| Khoa học | 6đ nhiều lựa chọn; 4đ tự luận giải thích thí nghiệm, xử lý tình huống sức khỏe/môi trường. |

Tiếng Việt: mẫu ghép Đọc hiểu 6đ + Viết 4đ là **bản nháp thang 10 có thể chỉnh**, không thay cơ cấu chấm riêng Đọc (gồm thành tiếng) và Viết, không tính điểm tổng hợp môn. Đọc thành tiếng do giáo viên/nhà trường tổ chức riêng. Theo báo cáo CV8677, đề chung lớp 5 chỉ có Đọc hiểu và Viết. AI được yêu cầu tự tạo ngữ liệu ngoài SGK, không chép sách và không bịa số trang. Trường/lớp phải áp dụng đúng ma trận được cơ quan quản lý công bố; mẫu ứng dụng không thay đề chung.

Tiếng Anh: prompt, ngữ liệu và đáp án yêu cầu bằng tiếng Anh, hướng dẫn chấm bằng tiếng Việt. Có `listeningScript` dành cho giáo viên, chỉ xuất ở tệp đáp án; không xuất kịch bản vào đề học sinh. Chưa tạo âm thanh. Giáo viên tổ chức phần Nghe và Nói, rà mức khó theo lớp. Máy chủ yêu cầu kịch bản nghe và ngữ liệu đọc với mẫu tương ứng; ngôn ngữ/chất lượng cần kiểm tra bằng AI thật.

## Tên bài và YCCĐ

Nạp **337 tên bài/unit** từ CSV bàn giao cho 5 môn mới lớp 4–5: Tiếng Việt 124, Tiếng Anh 40, Lịch sử và Địa lí 57, Khoa học 63, Tin học và Công nghệ 53. Chỉ lấy tên bài, thứ tự, lớp, tập, chủ đề và thông tin nguồn. **Không nhập cột `yccd_tt32_2018`** vì là câu tóm tắt. Không thay danh mục Toán đã có của PR #28. Mọi bài mới giữ `needsReview=true`; chưa xác nhận độc lập tính đầy đủ hoặc chính xác của tên bài.

Danh mục dùng chung ở chọn YCCĐ trong bài giảng, Soạn đề, Phiếu học tập và Nhận xét. Lớp 1–3 của các môn mới chưa có tên bài trong CSV: giáo viên nhập tên bài và YCCĐ. Các môn mới chưa có gợi ý YCCĐ nguyên văn; giáo viên tự nhập. Nhận xét môn học tiểu học giữ Hoàn thành tốt / Hoàn thành / Chưa hoàn thành.

Đã chuẩn bị chỗ nạp YCCĐ nguyên văn:

- `src/curriculum/verbatim-outcomes.json`: hiện rỗng; không thay bằng câu diễn giải.
- `docs/primary-subjects/yccd-nguyen-van-template.csv`: header `mon,lop,mach_noi_dung,yccd_nguyen_van,file_nguon,trang,link`.
- Chạy `python3 scripts/import-verbatim-outcomes.py <CSV đã đối chiếu PDF>`, rồi kiểm tra diff và commit. Công cụ kiểm tra cột, trường bắt buộc, lớp, trang và link HTTPS; **không tự chứng minh câu trích là nguyên văn**. Người nhập phải đối chiếu PDF.
- Môn dùng tên chuẩn trong bảng, `Ngoại ngữ 1`, `Tin học và Công nghệ`. Các YCCĐ đã nạp sẽ hiện checkbox với tên mạch, file, trang và link nguồn trong cửa sổ YCCĐ. Không tự gán một YCCĐ cho tất cả bài trong môn.

## Căn cứ và phạm vi xác minh

Không tra web theo yêu cầu bàn giao. Dùng [báo cáo được cung cấp ngày 10/12/2026](primary-subjects/SOURCE_REPORT.md) và CSV được chỉ định. Các nhãn xác minh trong báo cáo thuộc người lập báo cáo; không phải kết quả kiểm tra pháp lý độc lập trong lượt này.

- TT27/2020/TT-BGDĐT ngày 04/09/2020, Điều 7 khoản 1 điểm b: môn/lớp/kỳ; điểm c: ba mức; điểm d: thang 10, không cho điểm thập phân. [PDF nguồn báo cáo dẫn](https://datafiles.chinhphu.vn/cpp/files/vbpq/2020/09/27-bgddt.signed.pdf).
- TT89/2026/TT-BGDĐT ngày 16/10/2026: theo báo cáo không sửa Điều 7; sửa Điều 14–15 về đề chung lớp 5. [PDF báo cáo dẫn](https://moet.gov.vn/upload/2007219/20261020/89_2026_TT_BGDDT.signed_4ef7d.pdf).
- CV8677/BGDĐT-GDPT ngày 02/12/2026: theo báo cáo đề chung Tiếng Việt lớp 5 gồm Đọc hiểu + Viết, thành tiếng tổ chức riêng. [Link báo cáo dẫn](https://xaydungchinhsach.chinhphu.vn/huong-dan-kiem-tra-dinh-ky-cuoi-ky-theo-de-kiem-tra-chung-voi-hoc-sinh-lop-5-lop-9-lop-12-119261203144422462.htm).
- Các tỉ lệ, dạng câu và danh mục tên bài ở mục 2–3 của báo cáo là nguồn tham khảo; cần giáo viên đối chiếu bản sách và hướng dẫn địa phương trước khi dùng.

## Ảnh và mẫu kiểm chứng

- [Chọn môn lớp 5](primary-subjects/subject-selection-grade5.png).
- [Ma trận mặc định Tiếng Việt lớp 5](primary-subjects/vietnamese-grade5-default-matrix.png).
- [Chọn môn màn hình 390px](primary-subjects/subject-selection-mobile.png).
- [Word ma trận Tiếng Việt lớp 5](primary-subjects/ma-tran-tieng-viet-lop5.docx).
- [Kết quả kiểm tra giao diện](primary-subjects/ui-verification.json).

Ảnh lấy từ ứng dụng chạy cục bộ, không gọi AI; Word ma trận tải bằng nút xuất thật và mở lại được bằng python-docx, có hai phần Đọc hiểu/Viết và ghi chú đọc thành tiếng. Chưa kiểm tra bố cục in trong Microsoft Word. Script `scripts/verify-primary-subjects.mjs` kiểm tra bộ lọc lớp/môn/kỳ, mẫu Tiếng Việt, tải Word, danh mục phiếu và mức nhận xét; không truy cập website bên ngoài. Phần gọi AI thật giao Code Chúa thực hiện; transport Claude trong test là mô phỏng.

Đường dẫn tuyệt đối ảnh và Word tại máy triển khai:

```
/Users/daongan/.openmausbot/task-workspaces/995bc783-bd38-4123-bba1-b43286b6faf8/e5563a80-ec6d-4b0d-a5a6-394f291b5c3d/e-learning-studio/docs/primary-subjects/subject-selection-grade5.png
/Users/daongan/.openmausbot/task-workspaces/995bc783-bd38-4123-bba1-b43286b6faf8/e5563a80-ec6d-4b0d-a5a6-394f291b5c3d/e-learning-studio/docs/primary-subjects/vietnamese-grade5-default-matrix.png
/Users/daongan/.openmausbot/task-workspaces/995bc783-bd38-4123-bba1-b43286b6faf8/e5563a80-ec6d-4b0d-a5a6-394f291b5c3d/e-learning-studio/docs/primary-subjects/ma-tran-tieng-viet-lop5.docx
```

## Kết quả kiểm tra ngày 10/12/2026

Cả ba lệnh kết thúc exit 0:

```
$ npx vitest run --maxWorkers=2
 Test Files  113 passed (113)
      Tests  1006 passed | 1 skipped (1007)

$ npm run build
✓ built in 3.86s

$ npm run build:server
✓ built in 203ms
```

13 kiểm tra mới bao phủ mọi tổ hợp lớp 1–5 × 4 kỳ × 6 môn; đổi lớp/kỳ; từng mẫu; ngữ liệu Tiếng Việt/Tiếng Anh; cấu trúc schema Claude; tách kịch bản nghe khỏi đề học sinh; nhãn Tin học/Công nghệ; số lượng và cờ nguồn của danh mục; chuyển bài giảng Tiếng Việt vẫn giữ hai phần. Build còn cảnh báo chunk lớn của ứng dụng. Không gọi AI thật, không triển khai, không gộp nhánh. PR mới đặt base `feat/teacher-worksheets-feedback` của PR #29.
