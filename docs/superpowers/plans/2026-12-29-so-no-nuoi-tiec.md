# Sổ nợ nuối tiếc hơn: kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Làm trên `main`, không tách nhánh; chỉ commit và deploy khi được yêu cầu.

**Goal:** Trang `/#/no` để lại cảm giác nuối tiếc sâu hơn, bằng những thứ suýt có được chứ không bằng thêm lời than.

**Architecture:** Chỉ sửa frontend, trong chunk riêng của trang. Không đổi API, không đổi DB, lời của hai người giữ nguyên.

**Tech Stack:** React 19, framer-motion, Tailwind 4, SVG vẽ tay. Không thêm thư viện.

**Spec:** mục 1–3 dưới đây, bổ sung cho `docs/superpowers/specs/2026-12-10-anh-no-em-design.md`.

## 1. Tham khảo và rút ra

| Nguồn | Rút ra cho trang này |
|---|---|
| Nghiên cứu về hối tiếc: hối tiếc là hình dung "đáng lẽ đã khác"; người ta nghĩ "giá như" nhiều hơn khi nhìn vào đoạn cuối của mối quan hệ | Cho thấy cụ thể cái đáng lẽ đã có, đặt gần cuối trang |
| Museum of Broken Relationships: mỗi vật một trang, nền trống, chữ ngắn | Mỗi cảnh một khoảng trống riêng, một hai câu |
| Mono no aware, yohaku no bi (vẻ đẹp của khoảng trống) | Tờ giấy nợ để trống; chiếc cốc chỉ còn nét viền |
| Bài viết về trang tưởng niệm: bố cục tĩnh, trung tính hợp hơn hiệu ứng dày | Mỗi phần một chuyển động, chậm |
| ui-ux-pro-max: Vintage Analog, Parallax Storytelling, Reduced Motion | Giữ tông giấy úa; dùng sticky, không chiếm quyền cuộn; có bản tĩnh |

Đã cân nhắc và loại: đếm ngày xa nhau (biến nỗi buồn thành con số, ngày nào mở cũng nặng thêm); chữ mờ dần tới không đọc được (hỏng tương phản); nhạc tự phát (spec gốc đã loại).

## 2. Thiết kế

1. **Con dấu bấm được.** Bấm "Chưa trả" → dấu "Đã trả" màu mực xanh hiện lên → 1,8 giây sau nhạt đi, "Chưa trả" quay lại, kèm dòng "Kiếp này không kịp nữa." Không lưu gì; spec gốc cấm trạng thái "đã trả" và điều đó vẫn đúng.
2. **Tờ giấy nợ để trống** đứng cuối sổ, đánh số tiếp theo, không tính vào tổng: chỉ có dòng kẻ và "Món này anh để trống. Có những điều viết bao nhiêu cũng thấy thiếu." Với 11 món thì nó lấp đúng ô trống cuối lưới.
3. **Phần V mới: "Một ngày bình thường".** Ô cửa sổ và cái bàn hai chiếc cốc đứng yên, trời ngoài cửa đổi theo sáng, trưa, chiều, tối. Cảnh cuối trời sáng lại, chiếc cốc thứ hai chỉ còn nét đứt.
4. **Lời kết** (thành Phần VI) nhắc tới lời em đã viết lại, và nói rõ không phải lỗi của ai.

## 3. Global Constraints

- Không câu nào trên trang được trách em hay làm em thấy có lỗi hơn: buồn vì tiếc, không vì trách.
- Repo công khai: không chép lời riêng của em vào code. Muốn hiện thì lấy từ API lúc chạy.
- Không bịa kỷ niệm: Phần V viết ở thì "sẽ", là tưởng tượng.
- Tương phản ≥ 4.5:1, chữ thân ≥ 15px, vùng chạm ≥ 44px, không tràn ngang ở 375px.
- `prefers-reduced-motion` và `lite`: cảnh đổi ngay, không chuyển động.

## Review Focus

- Bấm dấu liên tục, hoặc rời trang khi dấu chưa kịp phai: không lỗi, luôn về "Chưa trả".
- Sổ trống (0 món): không hiện tờ để trống và không gợi ý bấm dấu.
- Chưa có lời viết lại nào: lời kết không nhắc tới lời em.
- Cuộn ngược lên: cảnh cửa sổ đổi lại đúng.
- Điện thoại màn thấp: chữ không bị ô cửa sổ che.

## Task 1: Con dấu và tờ để trống

**Files:** Create `DebtStamp.jsx`, `BlankReceipt.jsx`; Modify `DebtReceipt.jsx`, `Ledger.jsx`, `debtBook.css`
**Interfaces:** `<DebtStamp title={string}>{ngày lập, hạn trả}</DebtStamp>`, `<BlankReceipt number={number} />`

- [x] Viết hai component, gắn vào sổ
- [x] Trình duyệt: bấm → thấy "Đã trả" → sau 3 giây lại là "Chưa trả" và có dòng "Kiếp này không kịp nữa."

## Task 2: Một ngày bình thường và lời kết

**Files:** Create `OrdinaryDay.jsx`, `DayWindow.jsx`, `ordinaryDayData.js`; Modify `Afterword.jsx`, `index.jsx`, `debtBook.css`
**Interfaces:** `<DayWindow scene={0..4} />`; `<OrdinaryDay />`; `Afterword` nhận thêm `replies={number}`

- [x] Viết component, đổi số phần của lời kết thành VI
- [x] Trình duyệt: cuộn qua 5 cảnh, `data-scene` lần lượt 0→4, cuộn ngược về đúng

## Task 3: Kiểm tra

- [x] `npm run lint`, `npm run build` sạch
- [x] Chụp màn hình 375 và 1280 trên DB tạm, cả hai tài khoản; không tràn ngang; lời hai người còn nguyên
