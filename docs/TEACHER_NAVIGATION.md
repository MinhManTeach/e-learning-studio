# Menu giáo viên

## Phạm vi rà soát

- Trang chủ `public/trang-chu.html`: trước có Giáo viên, Trò chơi, Học sinh, Soạn đề kiểm tra, Vào soạn bài.
- `public/tro-choi.html` và `public/hoc-sinh.html`: trước có Giáo viên, Trò chơi, Học sinh, Vào soạn bài.
- React `/giao-vien`: trước có thương hiệu về trang chủ, tài khoản; liên kết Soạn đề đứng riêng trên đầu nội dung.
- React `/giao-vien#soan-de`: trước có Kho bài giảng, tên trang, tài khoản.
- Trang pháp lý dùng liên kết quay lại; thanh công cụ trình biên tập và mục lục trình phát là điều khiển theo ngữ cảnh, giữ nguyên. Các ứng dụng học sinh được lưu hành ở các URL đã có, không nằm trong mã nguồn repo này.

## Cấu trúc mới

Thanh điều hướng chung: **Trang chủ · Giáo viên**. Menu Giáo viên có:

- **Soạn bài:** Bài giảng e-learning → `/giao-vien`.
- **Soạn đề:** Ma trận và đề kiểm tra → `/giao-vien#soan-de`.
- **Trò chơi học sinh:** Trò chơi gọi tên học sinh → `/tro-choi`; Tất cả ứng dụng học sinh → `/hoc-sinh`; Bé vui học cộng → `/hoc-sinh/be-vui-hoc-cong/`; English Adventure → `/hoc-sinh/english-adventure/`; Học viện AI nhí 3D → `/hoc-sinh/hoc-vien-ai-nhi-3d/`.

Thương hiệu và tài khoản/đăng nhập/mua lượt tiếp tục ở ngoài menu. Liên kết Kho bài giảng trong màn soạn đề vẫn là đường quay lại theo ngữ cảnh. Không đổi route hoặc URL. Chưa thêm chức năng YCCĐ hay mục không hoạt động; có thể thêm vào nhóm Soạn bài khi chức năng sẵn sàng.

## Duy trì

`src/navigation/teacher-menu.json` là cấu trúc chung. React đọc trực tiếp; sau khi đổi cấu trúc, chạy `node scripts/sync-teacher-menu.mjs --write` rồi Prettier cho ba trang HTML. Test kiểm tra cả ba trang khớp với cấu trúc chung. HTML có sẵn nội dung, không cần tải JSON khi truy cập và vẫn bấm được khi JavaScript tắt.

## Kiểm tra

- Vitest: cấu trúc, URL, ba nhóm, trạng thái mặc định đóng; đồng bộ aria-expanded; Escape; chạm ngoài; rời menu bằng bàn phím; nội dung HTML tĩnh và script tương tác.
- Browser tại máy phát triển: desktop 1280 × 720, rê chuột mở; Enter mở; Tab đến mục con; Escape đóng và trả focus về summary.
- Khung trình duyệt 390 × 700: trang chủ, trò chơi, học sinh, soạn bài và soạn đề đều mở được, không tràn ngang; menu nằm trong viewport. Kiểm tra thêm 320 px ở màn soạn bài đạt.
- Ảnh điện thoại là viewport 390 px trong Browser, chưa kiểm tra trên điện thoại vật lý. Môi trường local dùng tài khoản cục bộ; chưa xác minh menu với đăng nhập thật. Không triển khai VPS, không gộp main.
- Liên kết cũ giữ nguyên theo mã nguồn; chưa kiểm tra nội dung các ứng dụng học sinh triển khai riêng.

Kết quả lệnh:

```text
 Test Files  108 passed (108)
      Tests  973 passed | 1 skipped (974)
✓ built in 9.11s
✓ built in 520ms
```

Build giao diện có cảnh báo chunk lớn hơn 500 kB và chú thích thư viện zod; build vẫn đạt.

## Ảnh

![Máy tính — trang chủ](screenshots/teacher-menu/menu-desktop-home.png)
![Máy tính — soạn bài](screenshots/teacher-menu/menu-desktop-app.png)
![Điện thoại — trang chủ](screenshots/teacher-menu/menu-mobile-home.png)
![Điện thoại — soạn bài](screenshots/teacher-menu/menu-mobile-app.png)
![Điện thoại — soạn đề](screenshots/teacher-menu/menu-mobile-exam.png)
