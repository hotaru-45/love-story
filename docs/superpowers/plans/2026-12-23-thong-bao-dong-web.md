# Thông báo "web sắp đóng cửa" (trò đùa) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mỗi lần mở web hiện một hộp thoại "Trang web này sẽ đóng cửa vĩnh viễn" có đồng hồ đếm ngược tới hết ngày 24/12/2026; tắt đi là dùng web bình thường; qua mốc thì tự biến mất.

**Architecture:** Logic thời gian là module thuần `closingNotice.js` (kiểm bằng `node --test`, không cần test runner FE). Component `ClosingNotice.jsx` chỉ hiển thị, gắn một lần trong `App.jsx` phía trên `<Routes>` nên hiện ở mọi trang. Không đụng backend, không lưu gì: trạng thái "đã tắt" chỉ sống trong phiên trang.

**Tech Stack:** React 19, Tailwind 4 (token Midnight Rose), framer-motion (`MotionConfig` ở App đã lo giảm chuyển động), lucide-react.

**Spec:** yêu cầu của người dùng trong hội thoại 2026-12-23 (trò đùa doạ bạn gái; "mới vào thì nó hiện, tắt đi là xong"; đếm ngược "đến hết ngày mai").

## Global Constraints

- Mốc: `2026-12-24T23:59:59+07:00` (hết ngày mai, giờ Việt Nam — trùng ngày tròn 1 năm).
- Hiện lại mỗi lần tải trang; không lưu localStorage.
- Sau mốc: không render gì, web không đóng thật.
- Chữ tiếng Việt; dùng class sẵn có (`surface`, `btn-ghost`, `font-display`), không mã màu mới ngoài palette rose của Tailwind đã dùng trong dự án.
- Hộp thoại (ui-ux-pro-max "Modal Dialog Focus"): focus vào nút khi mở, Tab/Shift+Tab không ra khỏi hộp, Esc đóng, đóng xong trả focus về phần tử trước đó; nút ≥ 44px, có viền focus.
- Làm thẳng trên `main`, một commit.

## Review Focus

1. Người mở web đúng lúc 23:59:5x → đếm về 0 thì hộp tự đóng, không kẹt ở 00:00:00.
2. Giờ còn lại > 24 → hiển thị giờ dạng 25, 36… (không quấn về 0).
3. Máy lệch múi giờ (không phải +07) → mốc vẫn tính theo +07.
4. Bật giảm chuyển động → không có hiệu ứng lặp/nhảy số.
5. Hộp mở trên trang đăng nhập → không chặn được ô nhập sau khi bấm tắt.

---

### Task 1: Logic thời gian

**Files:**
- Create: `love-story/src/components/closing/closingNotice.js`
- Test: `love-story/src/components/closing/closingNotice.test.mjs`

**Interfaces:**
- Produces: `CLOSING_DEADLINE: number` (ms epoch), `timeLeft(now: number, deadline = CLOSING_DEADLINE) → { active: boolean, h: number, m: number, s: number }`

- [ ] **Step 1: Viết test**

```js
test('mốc theo +07', () => assert.equal(CLOSING_DEADLINE, Date.UTC(2026, 11, 24, 16, 59, 59)))
test('còn 37 giờ không quấn', () => assert.deepEqual(timeLeft(CLOSING_DEADLINE - (37*3600+5*60+9)*1000), { active: true, h: 37, m: 5, s: 9 }))
test('đúng mốc và sau mốc thì tắt', () => { assert.equal(timeLeft(CLOSING_DEADLINE).active, false); assert.equal(timeLeft(CLOSING_DEADLINE + 1).active, false) })
test('còn 500ms vẫn active, hiển thị 0 giây', () => assert.deepEqual(timeLeft(CLOSING_DEADLINE - 500), { active: true, h: 0, m: 0, s: 0 }))
```

- [ ] **Step 2:** `node --test src/components/closing/closingNotice.test.mjs` → FAIL (module chưa có)
- [ ] **Step 3:** Viết module (giây làm tròn xuống; `active = deadline - now > 0`)
- [ ] **Step 4:** Chạy lại → PASS

### Task 2: Hộp thoại

**Files:**
- Create: `love-story/src/components/closing/ClosingNotice.jsx` (thay bản nháp `src/components/ClosingNotice.jsx`, xoá bản nháp)
- Modify: `love-story/src/App.jsx` (import + `<ClosingNotice />` ngay sau `<AuthExpiryWatcher />`)

**Interfaces:**
- Consumes: `timeLeft`, `CLOSING_DEADLINE` từ Task 1.

Thiết kế (ui-ux-pro-max):
- Nền tối `bg-night/85` + blur; thẻ `surface` bo 2rem, viền đỏ mảnh trên đầu nhịp sáng chậm.
- Icon cảnh báo trong vòng tròn hồng, nhịp đập nhẹ; nhãn nhỏ "Thông báo quan trọng".
- Tiêu đề `font-display`: "Trang web này sẽ đóng cửa vĩnh viễn".
- 3 ô giờ/phút/giây, số `tabular-nums`; mỗi lần đổi số thì số cũ trượt lên, số mới trượt vào (`AnimatePresence` theo key = giá trị).
- Câu dưới: "Sau thời gian trên, toàn bộ kỷ niệm, thư từ và hình ảnh ở đây sẽ không thể truy cập được nữa."
- Nút `btn-ghost` rộng hết: "Mình đã hiểu".
- `role="alertdialog"`, `aria-modal`, `aria-labelledby/-describedby`; số đếm `aria-hidden`, kèm một dòng `sr-only` (không live) đọc thời gian còn lại.
- Focus: lưu `document.activeElement` khi mở, focus nút; Tab/Shift+Tab giữ trong hộp (hộp chỉ có 1 nút → `preventDefault` và focus nút); Esc đóng; đóng thì focus lại phần tử đã lưu.
- Khoá cuộn nền khi mở (`document.body.style.overflow = 'hidden'`, trả lại khi đóng).

- [ ] **Step 1:** Viết component + gắn App
- [ ] **Step 2:** `npx eslint .` → 0 problems; `npx vite build` → OK
- [ ] **Step 3:** Trình duyệt 390×844 và 1280×800: hộp hiện ở `/` và `/#/home`; số giây chạy; Tab không ra khỏi hộp; Esc đóng; sau đóng ô đăng nhập nhập được; giả lập giờ sau mốc (override `Date.now`) → không hiện
- [ ] **Step 4:** Commit trên `main`: "Thêm thông báo đùa: web sắp đóng cửa, đếm ngược tới hết 24/12"

### Task 3: Đưa lên web

- [ ] **Step 1:** `git push origin main`
- [ ] **Step 2:** `npm run deploy` trong `love-story/`; kiểm tra tên `assets/index-*.js` trên https://hotaru-45.github.io/love-story/ khớp `dist/index.html`
