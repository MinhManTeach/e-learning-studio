# lopso.vn: hiện trạng và cách làm tiếp (cập nhật 10/12/2026)

Tệp này dành cho bất kỳ trợ lý AI hay lập trình viên nào nhận làm tiếp dự án,
không phụ thuộc mô hình nào. Đọc tệp này trước, rồi mới đọc các tệp khác.
`docs/CLAUDE_HANDOFF.md` là ghi chép cũ (10/10/2026), nhiều chỗ đã lỗi thời.

## 1. Người làm và cách làm việc

- Chủ dự án: Man (GitHub `MinhManTeach`), giáo viên Tin học tiểu học, vừa làm
  vừa học lại lập trình. Dùng LMS360.vn ở trường.
- Trả lời và giải thích bằng **tiếng Việt**: mỗi thay đổi nói ngắn đổi gì, vì sao.
- Tự làm nhiều, chỉ hỏi khi cần Man quyết. **Hỏi trước khi merge vào `main`**
  và trước việc không hoàn tác được (xoá dữ liệu, đổi máy chủ thật, gửi tin ra ngoài).
- Mọi thay đổi có test (`npm test`, Vitest). Làm trên nhánh riêng, mở PR, Man duyệt rồi mới gộp.
- Không đưa khoá bí mật vào repo. Khoá thật chỉ nằm trên VPS (`/etc/lopso.env`)
  hoặc `.env.local` trên máy Man (tệp này không lên GitHub).

## 2. Các sản phẩm trên lopso.vn

Một máy chủ Node (repo này) phục vụ toàn bộ trang. Thứ tự ưu tiên của Man:

1. **Trình soạn bài giảng / SCORM cho giáo viên** (`/giao-vien`): sản phẩm chính, thu phí lượt AI.
2. **English Adventure** (`/hoc-sinh/english-adventure/`): app tiếng Anh A1–A2, bán gói.
3. **Bé Vui Học Cộng** (`/hoc-sinh/be-vui-hoc-cong/`): toán cho trẻ 4–6 tuổi, miễn phí, để quảng bá.
4. **Học Viện AI Nhí 3D** (`/hoc-sinh/hoc-vien-ai-nhi-3d/`): app học sinh.
5. **Trò chơi gọi tên học sinh** (`/tro-choi`): miễn phí, để kéo giáo viên vào trang.

Ba app học sinh nằm ở repo riêng: `MinhManTeach/be-vui-hoc-cong`,
`MinhManTeach/English-Adventure`, `MinhManTeach/hoc-vien-ai-nhi-3d`.

## 3. Các trang (địa chỉ → tệp trong repo)

| Địa chỉ                              | Nội dung                                                                             | Tệp                                                                           |
| ------------------------------------ | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `/`                                  | Trang chủ: mục giáo viên, mục học sinh (3 app), trò chơi gọi tên, nút "Vào soạn bài" | `public/trang-chu.html`, `public/trang-chu/home.css`                          |
| `/giao-vien`                         | Trình soạn bài (React + Vite, chạy trong trình duyệt)                                | `src/`, `index.html`                                                          |
| `/hoc-sinh`                          | Danh sách 3 app học sinh                                                             | `public/hoc-sinh.html`                                                        |
| `/hoc-sinh/<tên>/`                   | App học sinh đã build sẵn, lấy từ `APPS_DIR` trên VPS                                | repo riêng của từng app                                                       |
| `/tro-choi`                          | 7 trò gọi tên học sinh                                                               | `public/tro-choi.html`, `public/tro-choi/`                                    |
| `/dieu-khoan`, `/chinh-sach-bao-mat` | Trang pháp lý                                                                        | `public/dieu-khoan.html`, `public/chinh-sach-bao-mat.html`, `public/phap-ly/` |

Liên hệ ghi trên trang: `minhmanteach@gmail.com`.

## 4. Trình soạn bài giảng (`/giao-vien`)

Bài giảng lưu ngay trong trình duyệt của giáo viên (IndexedDB), không lưu trên máy chủ.

- Nhập PowerPoint (giữ slide gốc, âm thanh, video, chữ hiện dần) và giáo án Word.
- Sửa bài: kéo thả, sửa chữ, hoàn tác, thứ tự xuất hiện. Có giao diện "Vui nhộn" cho tiểu học.
- Câu hỏi: nhiều đáp án đúng; câu chưa rõ đáp án thì báo đỏ, không cho xuất.
- **AI thiết kế bài giảng** (tính lượt): một lần gọi cho cả bài, thêm 3–6 hoạt động
  (sắp xếp, phân loại, nối, đúng/sai, trắc nghiệm, tình huống). Mặc định `claude-haiku-5-5`.
- **AI viết lời giảng** khớp hiệu ứng, đọc bằng giọng trình duyệt
  (giọng Google chỉ bật khi đặt `LECTURE_AI_VOICE=1`).
- Xuất gói **SCORM 1.2, SCORM 2004** hoặc HTML5. Đã chạy thật trên LMS360.vn.
- Sao lưu và khôi phục bài (chưa gồm video).

## 5. Tài khoản, lượt AI và thanh toán

- Đăng nhập Google (OIDC + PKCE, bắt buộc email đã xác thực). Chưa có Zalo.
- Mỗi tài khoản có 1 lượt AI miễn phí mỗi tháng (theo giờ Việt Nam), không cộng dồn.
  Không tặng lượt khi đăng ký; dùng lượt miễn phí trước, sau đó mới trừ lượt mua.
  Lượt mua vẫn giữ nguyên, không hết hạn. `FREE_MONTHLY` mặc định là 1;
  biến cũ `FREE_CREDITS` không còn được đọc, kể cả khi máy chủ vẫn đặt bằng 3.
- Chỉ trừ lượt khi AI trả kết quả dùng được. Mỗi người một yêu cầu AI cùng lúc.
- Bảng giá (`server/web/payos.ts`):
  - `TEACHER_MONTH`: 49.000đ, 50 lượt.
  - `TEACHER_YEAR`: 399.000đ, 600 lượt.
  - `ENGLISH_A1`, `ENGLISH_A2`: 99.000đ mỗi gói, mua một lần, mở nội dung English Adventure.
- Thanh toán qua **PayOS** (VietQR). Chỉ cộng khi webhook có chữ ký đúng, đúng số tiền,
  và mỗi đơn chỉ cộng một lần.
- Hồ sơ bé và tiến độ học lưu theo tài khoản phụ huynh (`/api/kids`), hiện chỉ cho `english-adventure`.

## 6. Máy chủ

- Mã nguồn: `server/web/`.
  - `main.ts`: khởi động.
  - `app.ts`: định tuyến, phục vụ tệp tĩnh, giới hạn tần suất.
  - `store.ts`: SQLite bằng `node:sqlite`, tệp `DATA_DIR/app.db`.
  - `google.ts`: đăng nhập.
  - `payos.ts`: thanh toán.
- API chính:
  - Đăng nhập: `/auth/google`, `/auth/google/callback`, `/auth/logout`.
  - Tài khoản và thanh toán: `/api/me`, `/api/plans`, `/api/pay/create`, `/api/pay/webhook`.
  - AI soạn bài: `/api/lesson-ai/studio/status|design|lecture`.
  - Giọng đọc: `/api/tts` (giới hạn 300 câu/10 phút mỗi IP, 300.000 ký tự/ngày toàn web).
  - Hồ sơ bé: `/api/kids`.
- Biến môi trường (chỉ tên, giá trị nằm trong `/etc/lopso.env` trên VPS):
  - Chung: `PUBLIC_URL`, `PORT`, `DATA_DIR`, `APPS_DIR`, `STATIC_DIR`, `SESSION_DAYS`, `FREE_MONTHLY`.
  - AI: `LESSON_AI_API_KEY`, `LESSON_AI_MODEL`, `LESSON_AI_PROVIDER`, `LESSON_AI_THINKING`.
  - Đăng nhập Google: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
  - Thanh toán: `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`.
  - Giọng đọc: `GOOGLE_TTS_API_KEY`, `TTS_DAILY_CHARS`, `LECTURE_AI_VOICE`.
- Lệnh: `npm run dev` (soạn bài trên máy), `npm test`, `npm run build && npm run build:server`,
  `npm start` (chạy `dist-server/main.js`).

## 7. VPS đang chạy lopso.vn

Bố trí thật trên VPS (khác tên trong `docs/TRIEN_KHAI.md`, tệp đó viết khi còn tên "giangvui"):

| Thứ                      | Ở đâu                                 |
| ------------------------ | ------------------------------------- |
| Mã nguồn repo này        | `/opt/lopso/app`                      |
| Cấu hình, khoá           | `/etc/lopso.env`                      |
| Dịch vụ systemd          | `lopso`                               |
| Mã nguồn app học sinh    | `/opt/lopso/src/<tên>`                |
| Bản sao lưu sổ tài khoản | `/opt/lopso/backup/app-<ngày giờ>.db` |
| Phía trước               | Caddy (HTTPS) chuyển tới cổng Node    |

**Cập nhật trang sau khi `main` có thay đổi** (chạy trên VPS):

```bash
cd /opt/lopso/app && git pull && bash scripts/cap-nhat-vps.sh
```

Script `scripts/cap-nhat-vps.sh` làm lần lượt:

1. Sao lưu `app.db`.
2. Build lại repo này.
3. Kéo và build 3 app học sinh, rồi thay bản cũ.
4. Khởi động lại `lopso`.
5. In mã trạng thái các trang. Mong đợi `200`, riêng `/api/me` là `401`.

## 8. Trò chơi gọi tên (`/tro-choi`)

- Không cần đăng nhập. Danh sách lớp chỉ lưu trên máy (localStorage).
- Có tuỳ chọn "Không gọi lại bạn đã gọi", có âm thanh, toàn màn hình, phím cách để chơi.
- Mã: `public/tro-choi/app.js` (giao diện), `logic.js` (phần tính toán có test trong `tests/tro-choi.test.js`),
  `tro-choi.css`, hình WebP trong `public/tro-choi/img/`.
- Máy luôn bốc tên trước, rồi trò chơi diễn cảnh tới đúng tên đó, nên kết quả công bằng.
- 7 trò:

| Trò              | Cách chơi                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------ |
| Vòng quay        | Bánh xe tên cả lớp                                                                                           |
| Lật thẻ          | Thẻ số, lật ra tên                                                                                           |
| Đua thú          | 8 con vật chạy, mỗi lượt 8 bạn                                                                               |
| Máy quay tên     | Tên chạy dọc rồi dừng                                                                                        |
| Khu phố may mắn  | Dãy nhà có đường. Ông già Noel chạy qua các nhà, dừng ở nhà được chọn, để lại hộp quà                        |
| Đua bi           | Máy pinball có 2 tay đẩy, đủ bi cho cả lớp, trên bi chỉ ghi tên gọi. Bi lọt xuống trước thắng sau 15–20 giây |
| UFO bắt học sinh | Nền trời đêm. Học sinh tự đi lung tung trên cỏ, UFO lượn rồi hút một bạn lên                                 |

- Hình do **Codex (app OpenAI trên máy Man)** vẽ theo phong cách thống nhất:
  hoạt hình phẳng, màu tươi, viền xanh đậm `#1f2a44`, thiết kế gốc
  (không bắt chước giaoviensangtao.vn). Man không thích hình vẽ bằng code/CSS.
  - Trên máy Man, lệnh `codex` không có trong PATH. Chạy thẳng `codex.exe` trong
    `C:\Program Files\WindowsApps\OpenAI.Codex_*\app\resources\`, bằng lệnh
    `codex.exe exec --skip-git-repo-check --sandbox workspace-write -C <thư mục> -`
    với câu lệnh đưa vào stdin.
  - Ảnh PNG ra có nền trong suốt thật. Sau đó cắt viền và nén WebP bằng Pillow,
    mỗi ảnh khoảng 5–35 KB.

## 9. Việc còn dở / có thể làm tiếp

- **Ngay bây giờ:** VPS chưa chạy bản mới nhất. Ví dụ `/tro-choi/img/ufo.webp` còn trả 404.
  Cần chạy lệnh cập nhật ở mục 7.
- Trò gọi tên: chưa thử kỹ với lớp đông (trên 35 bạn) và chế độ toàn màn hình sau các thay đổi mới.
- Bản web chưa có: đăng nhập Zalo, vẽ tranh bằng AI (đang tắt), đồng bộ bài giảng lên mây,
  hoá đơn điện tử cho gói trường.
- Ý tưởng cũ trong `docs/CLAUDE_HANDOFF.md` mục "Việc tiếp theo":
  - nén video khi xuất;
  - trình phát trên điện thoại dọc;
  - gắn yêu cầu cần đạt (YCCĐ) vào trang hoạt động.

## 10. Tài liệu khác trong repo

- `docs/TRIEN_KHAI.md`: cách lấy khoá Google, PayOS và dựng VPS từ đầu.
  Tên đường dẫn trong đó cũ, xem mục 7 để biết tên thật.
- `docs/KE_HOACH_BAN_WEB.md`: kế hoạch bản web trả phí.
- `AI_SETUP.md`: cấu hình AI khi chạy trên máy.
- `PHASE_*_CHECKPOINT.md`, `SCHEMA_2_*.md`: lịch sử phát triển và định dạng dữ liệu bài giảng.
