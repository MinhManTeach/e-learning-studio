#!/usr/bin/env bash
# Cập nhật web lopso.vn và các app học sinh trên VPS.
# Chạy trên VPS: cd /opt/lopso/app && git pull && bash scripts/cap-nhat-vps.sh
set -euo pipefail

# Đọc DATA_DIR và APPS_DIR từ tệp cấu hình thật của máy chủ.
DATA_DIR=$(sudo grep -E '^DATA_DIR=' /etc/lopso.env | cut -d= -f2-)
APPS_DIR=$(sudo grep -E '^APPS_DIR=' /etc/lopso.env | cut -d= -f2-)
SRC=/opt/lopso/src   # nơi để mã nguồn các app học sinh
echo "DATA_DIR=$DATA_DIR  APPS_DIR=$APPS_DIR"

# 1) Sao lưu sổ tài khoản trước khi cập nhật (an toàn, không ảnh hưởng web đang chạy).
sudo mkdir -p /opt/lopso/backup
sudo node -e "new (require('node:sqlite').DatabaseSync)('$DATA_DIR/app.db').exec(\"vacuum into '/opt/lopso/backup/app-$(date +%F-%H%M).db'\")"

# 2) e-learning-studio (trình soạn bài + máy chủ)
cd /opt/lopso/app
git pull
npm ci
npm run build && npm run build:server

# 3) Các app học sinh: lấy mã mới, build đúng địa chỉ /hoc-sinh/<tên>/, chép dist sang APPS_DIR
command -v unzip >/dev/null || sudo apt-get install -y unzip
command -v bun >/dev/null || { curl -fsSL https://bun.sh/install | bash; export PATH="$HOME/.bun/bin:$PATH"; }
sudo mkdir -p "$SRC" && sudo chown "$USER" "$SRC"
for repo in be-vui-hoc-cong English-Adventure hoc-vien-ai-nhi-3d; do
  name=$(echo "$repo" | tr 'A-Z' 'a-z')
  if [ -d "$SRC/$name/.git" ]; then git -C "$SRC/$name" pull; else git clone "https://github.com/MinhManTeach/$repo.git" "$SRC/$name"; fi
  cd "$SRC/$name"
  if [ -f bun.lock ]; then bun install --frozen-lockfile; else npm ci; fi
  npx vite build --base=/hoc-sinh/$name/
  sudo mkdir -p "$APPS_DIR/$name"
  sudo rm -rf "$APPS_DIR/$name/dist.new" && sudo cp -r dist "$APPS_DIR/$name/dist.new"
  sudo rm -rf "$APPS_DIR/$name/dist.old"
  [ -d "$APPS_DIR/$name/dist" ] && sudo mv "$APPS_DIR/$name/dist" "$APPS_DIR/$name/dist.old"
  sudo mv "$APPS_DIR/$name/dist.new" "$APPS_DIR/$name/dist"
done

# 4) Khởi động lại máy chủ và kiểm tra
sudo systemctl restart lopso
sleep 3
systemctl is-active lopso
curl -s -o /dev/null -w "trang chu: %{http_code}\n" https://lopso.vn/
curl -s -o /dev/null -w "be-vui-hoc-cong: %{http_code}\n" https://lopso.vn/hoc-sinh/be-vui-hoc-cong/
curl -s -o /dev/null -w "english-adventure: %{http_code}\n" https://lopso.vn/hoc-sinh/english-adventure/
curl -s -o /dev/null -w "hoc-vien-ai-nhi-3d: %{http_code}\n" https://lopso.vn/hoc-sinh/hoc-vien-ai-nhi-3d/
curl -s -o /dev/null -w "/api/me (chua dang nhap, phai 401): %{http_code}\n" https://lopso.vn/api/me
