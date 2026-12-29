# ❤️ Love Story

Monorepo gồm 2 project độc lập:

| | Project | Là gì | README |
|---|---|---|---|
| 🖥️ | [`love-story/`](love-story) | Frontend — trang web kỷ niệm (React + Vite + Tailwind + Ant Design), deploy free trên GitHub Pages | [love-story/README.md](love-story/README.md) |
| ⚙️ | [`backend/`](backend) | Backend — API GraphQL + MongoDB, chỉ phục vụ đăng nhập thật cho trang Login của FE | [backend/README.md](backend/README.md) |

`render.yaml` ở gốc repo này là **Render Blueprint** — dùng để deploy
`backend/` lên [Render](https://render.com) (xem chi tiết trong
`backend/README.md`, mục "Deploy production").

## 🚀 Build & chạy cả 2 từ đầu (local)

```bash
git clone https://github.com/<username>/love-story.git
cd love-story

# 1) Backend — API đăng nhập (cần MongoDB chạy sẵn ở local hoặc Atlas)
cd backend
npm install
cp ex.env .env              # sửa MONGODB_DATA_URL nếu cần
npm run dev                  # http://localhost:3003, tự seed 2 tài khoản cặp đôi (+ tài khoản xem nếu có VIEWER_PASSWORD)
cd ..

# 2) Frontend — trang web chính (mở terminal khác)
cd love-story
npm install
npm run dev                  # http://localhost:5173 (mặc định của Vite)
```

Mở `http://localhost:5173`, đăng nhập `LHKD` hoặc `CNPT` với mật khẩu `COUPLE_PASSWORD`
trong `backend/.env`. Tài khoản xem `love` (chỉ đọc) chỉ được tạo khi đặt `VIEWER_PASSWORD`
— repo public nên không còn mật khẩu nào ghi cứng trong code.
Tài khoản `love` đã có sẵn (mật khẩu cũ `123456` đã lộ trong lịch sử git): đặt `VIEWER_PASSWORD`
thì lần khởi động sau server tự đổi sang mật khẩu mới; chưa đặt thì log báo lỗi nhắc đổi.

## ✨ Tính năng

Chương kỷ niệm, hành trình, album, tin nhắn, thư tháng, chương bí mật, điểm danh + chuỗi
ngày, cảm xúc, câu hỏi mỗi ngày (kèm **đoán câu trả lời của nhau** và tỉ lệ hiểu nhau),
đếm ngược, thư hẹn giờ (có thể **kèm giọng nói**), những điều muốn làm, ngày này năm xưa,
**cái chạm** (ôm/hôn/nhớ/ngủ ngon gửi push cho người kia, giới hạn 30 giây/lượt và
20 lượt/ngày), **bản đồ những nơi đã đi** (ghim trong form chương), **ghi âm giọng nói**
cho chương, trang **Một năm của mình** (`/#/nam-cua-minh`), **tải bản lưu trữ** một file
HTML tự chứa mở offline (Cài đặt → Tải bản lưu trữ), PWA + Web Push, trang ẩn `/#/no`.

**Cài đặt** và **Trang trí** (nút bảng màu: bộ màu, nền, hiệu ứng bay, phông tiêu đề) lưu theo tài khoản
(`love-story/src/utils/theme.js`). Hình minh hoạ 3D: Fluent Emoji của Microsoft, giấy phép MIT.

Thiết kế và plan: [`docs/superpowers/`](docs/superpowers).

## 📦 Build production

**Frontend** (deploy GitHub Pages, không cần server):

```bash
cd love-story
npm run build      # build thử, xem output ở dist/
npm run deploy      # build + đẩy thẳng lên nhánh gh-pages
```

**Backend** (cần host chạy Node.js 24/7 — Render/VPS/Railway...):

```bash
cd backend
docker build -t love-story-backend .
docker run -d -p 3003:3003 --env-file .env love-story-backend
```

Chi tiết đầy đủ (cách nối FE ↔ BE qua `VITE_API_URL`, deploy Render +
MongoDB Atlas free từng bước, các lỗi thực tế đã gặp khi deploy và cách
sửa) nằm trong README của từng project ở bảng trên — đọc `backend/README.md`
trước nếu định deploy production, vì FE phụ thuộc vào backend đã chạy sẵn.
