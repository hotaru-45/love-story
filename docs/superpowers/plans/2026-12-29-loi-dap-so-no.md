# Lời đáp trong sổ nợ: kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Làm trên `main`, không tách nhánh; chỉ commit khi được yêu cầu.

**Goal:** Tách lời của em ra khỏi lời của anh trong từng tờ giấy nợ, để nhìn vào là biết ai đang nói.

**Architecture:** Mỗi món nợ có thêm trường `reply` riêng, chỉ tài khoản nữ ghi được. Giao diện vẽ lời đáp thành một mảnh giấy khác dán dưới tờ giấy nợ. Script chạy một lần chuyển lời đã viết chung trong `body` sang `reply`.

**Tech Stack:** Mongoose, GraphQL, React 19, Tailwind 4, antd, node:test. Không thêm thư viện.

**Spec:** mục 1–2 dưới đây, bổ sung cho `docs/superpowers/specs/2026-12-10-anh-no-em-design.md` §6.4.

## 1. Phân tích

- Cả 11 món đang là `lời gốc` + `\n` + `lời em` trong một ô `body`: cùng font, cùng màu, sát dòng, và ký tên "Khánh Duy" cho cả hai.
- Chữ "anh/em" đổi vai giữa chừng mà không có dấu hiệu nào, nên người đọc phải tự đoán ai nói.
- Gốc rễ: sổ chỉ cho tài khoản nam ghi, không có chỗ cho em viết.

Đã cân nhắc:
- Chỉ thêm dòng trống hoặc in nghiêng: rẻ, nhưng vẫn chung một chữ ký, sửa lần sau lại lẫn. Loại.
- Tách thành món nợ riêng "Em nợ anh": mất mạch đối đáp, 11 tờ thành 22. Loại.
- **Mảnh giấy hồi âm dán dưới từng tờ.** Chọn.

## 2. Thiết kế

- Tờ trên giữ nguyên: lời anh, ngày lập, dấu CHƯA TRẢ, chữ ký anh. Kết thúc trọn vẹn rồi mới tới em.
- Mảnh dưới: giấy sáng hơn, một miếng băng dính giấy ở mép trên, chồng nhẹ lên tờ nợ. Nhãn "Em viết lại", lời em, ngày viết, chữ ký em.
- Mực xanh đen `#2c3e57` cho em, nâu cho anh. Không dựa riêng vào màu: còn có nhãn, chữ ký và khoảng cách.
- Chữ thân ≥ 16px, dòng 1.625, tương phản ≥ 4.5:1, vùng chạm ≥ 44px (ui-ux-pro-max: Contrast Readability, Readable Font Size, Line Height).
- Từ `md` xếp 2 cột, dùng subgrid để các tờ nợ cùng hàng và các mảnh hồi âm cùng hàng thẳng nhau.
- Quyền: chỉ tài khoản nữ viết/sửa/gỡ lời đáp. Anh không sửa được lời em, em không sửa được lời anh.

## Global Constraints

- `reply` tối đa 1200 ký tự; chuỗi rỗng nghĩa là gỡ lời đáp.
- Vẫn phải mở cổng câu hỏi mới đọc hoặc ghi được.
- Script mặc định chỉ xem trước; chỉ ghi khi có `--apply`.

## Review Focus

- `body` anh đã tự sửa khác bản gốc: script bỏ qua, không đoán.
- Chạy script hai lần: lần hai không đổi gì.
- Em vừa sửa `body` giữa lúc script chạy: không ghi đè (lọc theo `body` cũ).
- Anh sửa món nợ: `reply` còn nguyên.
- Lời đáp nhiều đoạn: giữ xuống dòng.

### Task 1: Backend

**Files:** `backend/models/schemas/T2012_DebtItems.js`, `backend/graphql/utils/debtBook.js`, `backend/graphql/schema/DebtBook.{gql,js}`, `backend/graphql/utils/archive.js`; test `backend/test/{debtBook,archive}.test.js`

**Produces:** `cleanReply(s)`, `canReplyDebt(me)`, `splitLegacyBody(body) → {body, reply} | null`; `DebtItem.reply/reply_name/reply_at`, `DebtPage.can_reply`, `DebtReply_save(_id: ID!, reply: String!): DebtItem`

- [x] Viết test cho ba hàm trên, `shapeDebtItem` và bản lưu trữ; chạy, thấy đỏ
- [x] Viết code; `npm test` xanh

### Task 2: Script tách dữ liệu cũ

**Files:** `backend/seed/splitDebtReplies.js`

- [x] `node seed/splitDebtReplies.js [--env=TÊN_BIẾN] [--apply]`, chỉ in số thứ tự và độ dài
- [x] Thử trên DB tạm ở máy: xem trước, ghi, chạy lại lần hai, một món đã sửa lời gốc

### Task 3: Giao diện

**Files:** tạo `DebtReply.jsx`, `ReplyEditor.jsx`; sửa `Ledger.jsx`, `index.jsx`, `debtBook.css`, `loveStoryApi.js`, `archiveHtml.js`

- [x] API `saveDebtReply({ _id, reply })`; mảnh hồi âm; khung viết có hiện lại lời anh
- [x] Lint, build; chụp ở 375px và 1280px bằng cả tài khoản nam và nữ

### Task 4: Đưa lên web (cần chủ dự án đồng ý)

- [ ] Commit, push `main` → chờ Render → `npm run deploy` → chạy script với `--apply`

Thứ tự này quan trọng: tách dữ liệu trước khi web mới lên thì lời em sẽ tạm biến mất khỏi trang.
