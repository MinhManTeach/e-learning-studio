# Nạp 477 YCCĐ lớp 4–5 vào PR #30

Đọc hai tệp do Code Chúa chỉ định, UTF-8 BOM, ngày 10/12/2026. Không tra web trong lượt này. “Nguyên văn” là tính chất được người bàn giao xác nhận; triển khai đã đối chiếu **toàn bộ 477 chuỗi** với CSV, chưa kiểm tra lại PDF gốc. Không sửa câu, dấu, khoảng trắng, tên mạch hoặc nguồn.

| Môn/phần | Lớp 4 | Lớp 5 |
|---|---:|---:|
| Khoa học | 77 | 54 |
| Lịch sử và Địa lí | 79 | 74 |
| Tiếng Việt | 46 | 36 |
| Tin học | 29 | 19 |
| Công nghệ | 12 | 25 |
| Tiếng Anh | 13 | 13 |

## Dữ liệu và cập nhật sau

- Dữ liệu chạy ứng dụng: `src/curriculum/verbatim-outcomes.json`, giữ `id`, `mon`, `lop`, `mach_noi_dung`, `yccd_nguyen_van`, `file_nguon`, `trang`, `link`, `nhan` từ CSV. Thêm `subject` chuẩn hóa, `part`, `sua_doi`, `needsReview` để hiển thị.
- Hai CSV gốc được lưu trong `src/curriculum/sources/`, phục vụ tái nhập và so sánh hồi quy. Tệp ánh xạ hiện chứa mã `YCCD-xxx`, không nhập cột này như văn bản YCCĐ.
- 153 YCCĐ Lịch sử và Địa lí đã cập nhật theo CSV TT17/2025, không còn cờ cần đối chiếu. 36 dòng sửa/thêm có ghi chú “Sửa theo TT17/2025”. Xem [báo cáo sửa đổi](TT17_2025_YCCD.md). Cờ nguồn tham khảo của **tên bài SGK** vẫn độc lập, không được đổi thành xác minh nguyên văn chỉ vì đã nạp YCCĐ.
- Có thể thay dữ liệu sau mà không sửa giao diện: giữ ID ổn định khi cập nhật câu/nguồn; nhập cột tùy chọn `sua_doi` và `can_doi_chieu=false` sau khi đã kiểm tra sửa đổi. Nếu ID đổi, cập nhật CSV ánh xạ tương ứng. Giao diện đọc trực tiếp trạng thái sửa đổi từ dữ liệu.
- Tái nhập: `python3 scripts/import-verbatim-outcomes.py src/curriculum/sources/yccd-nguyen-van-lop-4-5.csv src/curriculum/sources/book-outcome-mapping.csv --reviewed-tt17`. Công cụ kiểm tra ID duy nhất, nguồn/trang/link, mã ánh xạ đúng môn/lớp; không tự đánh giá tính chính xác chuyên môn của ánh xạ.

## Luồng giáo viên

Bộ chọn dùng chung trong bài giảng, Soạn đề và Phiếu học tập. Khoa học/Lịch sử và Địa lí/Tin học và Công nghệ: chọn bài để xem YCCĐ theo bảng ánh xạ; có nút xem cả danh sách lớp. Bài Ôn tập, bài không ánh xạ hoặc chưa chọn bài: hiển thị toàn bộ danh sách của môn/lớp. Tin học và Công nghệ vẫn một môn, tiêu đề nhóm phân biệt Tin học/Công nghệ.

Tiếng Việt và Tiếng Anh: luôn hiển thị danh sách theo lớp, nhóm theo mạch nội dung/kỹ năng của CSV, không nhận một bài SGK là toàn bộ chương trình lớp. Giáo viên tick chọn hoặc sửa văn bản trước khi gọi AI. Phần chọn không tự động tick tất cả yêu cầu theo ánh xạ.

Câu đã chọn nằm trong `curriculumOutcomes` gửi soạn đề và `context.outcomes` gửi phiếu học tập, dùng cơ chế hiện có. Trong bài giảng, áp dụng YCCĐ giữ nội dung ở trang mục tiêu và nguồn tham chiếu như trước.

**Giới hạn bảng ánh xạ:** nhập theo file được bàn giao, chưa thẩm định lại chuyên môn từng bài. Ví dụ Bài 1 Khoa học 4 có mã YCCD-125 về yếu tố sống của thực vật bên cạnh các yêu cầu về nước. Không tự xóa hay sửa ánh xạ; giáo viên cần chọn đúng phạm vi. Cửa sổ ghi rõ đây là gợi ý từ bảng bàn giao, không tự áp dụng.

## Ảnh và kiểm tra

- [Phần chọn YCCĐ Khoa học 4](primary-subjects/khoa-hoc-4-outcome-picker.png).
- [Toàn màn hình, đã tick YCCD-087](primary-subjects/khoa-hoc-4-selected-outcome.png).
- [Kết quả kiểm tra giao diện](primary-subjects/verbatim-ui-verification.json).

Đường dẫn tuyệt đối ảnh chính:

```
/Users/daongan/.openmausbot/task-workspaces/995bc783-bd38-4123-bba1-b43286b6faf8/e5563a80-ec6d-4b0d-a5a6-394f291b5c3d/e-learning-studio/docs/primary-subjects/khoa-hoc-4-outcome-picker.png
```

Kiểm tra mới so khớp mọi dòng/các trường với CSV (bao gồm vài mẫu được chọn ở UI), số lượng từng môn/lớp, tính đúng môn/lớp của ID, fallback bài ôn tập, nhóm kỹ năng/ngữ liệu và cờ sửa đổi. Transport mô phỏng xác nhận chính chuỗi YCCD-087 có trong yêu cầu gửi Claude cho cả đề và phiếu. Kiểm tra giao diện cục bộ cũng tick yêu cầu, tạo phiếu và đề với phản hồi mô phỏng; không gọi AI trả phí.

Mẫu CSV đã cập nhật header `id,mon,lop,mach_noi_dung,yccd_nguyen_van,file_nguon,trang,link,nhan,sua_doi,can_doi_chieu`. Hai trường cuối tùy chọn; các trường nguồn và ID bắt buộc. Bản hiện tại dùng cờ nhập `--reviewed-tt17` theo nguồn đã bàn giao để bỏ cảnh báo chờ đối chiếu; trường `can_doi_chieu` vẫn có thể ghi đè trạng thái riêng từng dòng.

## Kết quả kiểm tra trước đợt sửa TT17 (xem kết quả mới ở báo cáo TT17)

```
$ npx vitest run --maxWorkers=2
 Test Files  115 passed (115)
      Tests  1013 passed | 1 skipped (1014)

$ npm run build
✓ built in 13.79s

$ npm run build:server
✓ built in 915ms
```

Cả ba lệnh exit 0. Build còn cảnh báo chunk lớn. Kiểm tra UI cục bộ đạt: chọn YCCD-087 Khoa học 4, hai yêu cầu AI đều chứa đúng chuỗi; phản hồi mô phỏng, không gọi AI trả phí. SHA-256 của hai CSV nguồn được ghi tại `primary-subjects/source-sha256.json`. Không gộp hoặc triển khai.
