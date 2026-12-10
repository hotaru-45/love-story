# "Anh nợ em": thiết kế

Ngày: 10/12/2026. Viết dựa trên code ở commit `67ab17d`.

## 1. Mục đích

Hai người đã cùng biết trước cái kết: sẽ chia tay. Trang "Anh nợ em" là nơi ghi lại những thứ không bao giờ trao được cho nhau, như hôn lễ, tấm thiệp cưới, chiếc nhẫn hay căn nhà chung. Cả hai đều xem được. Giọng điệu **buồn hẳn**: không an ủi, không có "đã trả một phần", không có nút "hoàn thành".

Phần trọng tâm là **một tấm thiệp cưới thật đẹp nhưng không bao giờ được gửi đi**.

## 1b. Thay đổi sau phản hồi (10/12/2026)

- **Chỉ tài khoản nam được ghi**: món nợ, lời trên thiệp, câu hỏi bí mật. Tài khoản nữ và tài khoản xem chỉ đọc (vẫn tự mở/khoá trang cho mình được). Vì vậy bỏ phía "Em nợ anh" và tablist; sổ chỉ còn "Anh nợ em". Ghi chú ở §2 mục 4 và §6.4 về hai phía không còn hiệu lực.
- **Bố mẹ**: em đã gặp bố mẹ anh, anh chưa gặp bố mẹ em. Mặc định Nhà trai: "Bố mẹ anh, những người đã thương em như con"; Nhà gái: "Bố mẹ em, những người anh chưa một lần được gặp". Thêm món nợ thứ 11 "một lần thưa chuyện với bố mẹ em" (icon vest).
- **Vest chú rể và váy cưới**: hai bộ đồ vẽ nét mảnh (SVG, màu foil) treo trên móc hai bên phong bì, đung đưa chậm, chú thích "Bộ vest chưa từng mặc" / "Chiếc váy chưa từng thử". Dưới `lg` thì đứng cạnh nhau phía trên phong bì. Icon `dress` và `suit` của món nợ là SVG vẽ riêng cùng nét.

## 2. Mục tiêu, không làm, phản mục tiêu

**Mục tiêu**
1. Một trang riêng, ẩn hẳn, ở `/#/no`. Không có link trên nav. Lối vào là một dòng chữ rất mờ ở cuối Lá thư (FinalLetter).
2. Muốn vào trang phải trả lời một câu hỏi bí mật. Server kiểm tra câu trả lời và ghi nhớ từng tài khoản đã mở.
3. Tấm thiệp cưới: phong bì có tem sáp → mở nắp → thiệp trượt ra → lớp giấy can (vellum) ghi tên hai người → nhấc lớp giấy can lên thì thấy thiệp chính. Cả hai người đều sửa được nội dung thiệp.
4. Sổ nợ có 2 phía: "Anh nợ em" do tài khoản nam viết, "Em nợ anh" do tài khoản nữ viết. Mỗi món nợ là một tờ giấy nợ đóng dấu **CHƯA TRẢ**, ghi "Hạn trả: kiếp sau". Ai viết thì người đó sửa và xoá được.
5. Lời kết: "Tổng cộng N món nợ. Không món nào trả được."
6. Có sẵn 10 món nợ mặc định phía anh, để trang không trống ngay lần mở đầu. Bạn nam sửa lại theo lời mình.

**Không làm:** nhạc riêng (chưa có file nhạc), mail hay thông báo đẩy (trang này không nên tự "gõ cửa" ai), chia sẻ ra ngoài, trạng thái "đã trả".

**Phản mục tiêu**
- Nội dung trang (thiệp, món nợ) lộ ra trước khi trả lời đúng câu hỏi, kể cả qua tab Network. Server phải từ chối `Debt_page` khi tài khoản chưa mở.
- Đáp án câu hỏi bí mật bị lộ: không được lưu dạng thô và không được trả về client.
- Trang chính chậm đi: trang mới phải lazy-load thành chunk riêng, trang chính chỉ thêm đúng một dòng chữ và một link.
- Giọng điệu bị pha loãng: không dùng màu hồng, không có tim bay hay confetti trên trang này.

## 3. Ràng buộc

- Giữ đúng các quy ước backend: resolver được bọc `check_tenant` + `authentication`; ghi dữ liệu phải qua `getMemberOrThrow` (tài khoản xem `love` chỉ được đọc); collection mới phải được thêm vào `ensureIndexes`.
- Tài khoản `love` (`partner = ''`) vẫn mở và đọc được trang, nhưng không ghi được.
- Không thêm thư viện. Dùng framer-motion, antd, lucide có sẵn. Font dùng Cormorant Garamond và Great Vibes đang có.
- Tôn trọng `prefers-reduced-motion` và lớp `lite-mode`: khi đó phong bì mở ngay, không chạy animation.

## 4. Các cách làm đã cân nhắc

- **A. Trang riêng `/#/no`** với bầu không khí riêng (giấy úa, mực nâu, son đỏ cũ), lazy-load. ✅ **Đã chọn.** Bạn đã giao phần chọn cho tôi khi không trả lời câu hỏi chọn cách. Lý do: chỉ có trang riêng mới buồn trọn vẹn được.
- **B. Một section bị khoá trên trang chính.** Rẻ hơn, nhưng bị kẹp giữa các section màu hồng nên nỗi buồn bị pha loãng. Loại.

Lối vào:
- Câu hỏi bí mật ở cuối FinalLetter. ✅ **Đã chọn.** Câu hỏi chỉ hai người biết đáp án cũng là một phần của nỗi buồn.
- Giữ lâu trái tim ở footer: loại, vì khó phát hiện trên điện thoại.
- Tự mở theo ngày: loại, vì cả hai đã biết trước nên không cần bất ngờ.

## 5. Dữ liệu và API

**Collection `debt-items`** (`T2012_DebtItems`)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `author_id` | String | id người viết (Users) |
| `author_partner` | `male` \| `female` | phía nào nợ |
| `title` | String, ≤ 80 | "một đám cưới". Giao diện tự thêm tiền tố "Anh nợ em:" |
| `body` | String, ≤ 1200 | vài dòng kể |
| `icon` | enum | `church`, `ring`, `invitation`, `dress`, `photo`, `home`, `honeymoon`, `baby`, `aging`, `promise`, `other` |
| `sort_order` | Number | thứ tự hiển thị |
| `is_delete` | Boolean | xoá mềm |
| `created_at` | — | timestamps |

**Collection `debt-book`** (`T2013_DebtBook`), chỉ có một bản ghi `key: 'main'`

| Trường | Ghi chú |
|---|---|
| `question` (≤ 160) | câu hỏi bí mật |
| `answer_hash` | HMAC-SHA512 của đáp án đã chuẩn hoá, khoá = `SECRET_PASS + tenant + ':debt'` |
| `unlocked_ids` | danh sách id tài khoản đã mở |
| `seeded` | đã tạo 10 món nợ mặc định chưa |
| `invitation` | `{groom, bride, groom_family, bride_family, verse, date_text, lunar_text, place_text, closing}` |

**Chuẩn hoá đáp án:** NFD → bỏ dấu → `đ` thành `d` → chữ thường → chỉ giữ `[a-z0-9]`. Nhờ vậy `24/12/2025`, `24-12-2025` và `24122025` đều được coi là một đáp án.

**Giá trị mặc định** khi chưa có bản ghi:
- Câu hỏi: "Ngày mình bắt đầu yêu nhau? (dd/mm/yyyy)". Đáp án lấy từ `settings.start_date`.
- Tên trên thiệp lấy từ `couple_person1` và `couple_person2`.
- Bản ghi được tạo lười bằng upsert lần đầu có ai gọi tới, không cần sửa `server.js`.

**GraphQL**

```graphql
type DebtGate { question: String, unlocked: Boolean }
type DebtInvitation { groom bride groom_family bride_family verse date_text lunar_text place_text closing: String }
type DebtItem { _id: ID, title: String, body: String, icon: String, author_partner: String, author_name: String, is_mine: Boolean, sort_order: Int, created_at: String }
type DebtPage { me_partner: String, can_write: Boolean, invitation: DebtInvitation, items: [DebtItem] }

Query    Debt_gate: DebtGate
Query    Debt_page: DebtPage                     # chưa mở → lỗi "DEBT_LOCKED"
Mutation Debt_unlock(answer: String!): DebtGate  # sai → lỗi "Chưa đúng…"
Mutation Debt_lock: DebtGate                     # tự khoá lại cho tài khoản mình
Mutation DebtGate_update(question: String!, answer: String!): DebtGate        # cần là thành viên và đã mở
Mutation DebtInvitation_update(...9 trường tuỳ chọn): DebtInvitation          # cần là thành viên và đã mở
Mutation DebtItem_create(title: String!, body: String, icon: String): DebtItem
Mutation DebtItem_update(_id: ID!, title: String, body: String, icon: String): DebtItem   # chỉ người viết
Mutation DebtItem_delete(_id: ID!): Boolean                                    # chỉ người viết
```

- Mọi query và mutation, trừ `Debt_gate` và `Debt_unlock`, đều yêu cầu tài khoản đã mở. Việc này kiểm tra ở server.
- **Chống dò đáp án:** sai 5 lần thì khoá 10 phút, đếm theo từng user, lưu trong bộ nhớ tiến trình. Như vậy là đủ cho 2 người dùng.
- Các hàm thuần đặt trong `graphql/utils/debtBook.js`: `normalizeAnswer`, `hashAnswer`, `cleanDebtTitle`, `cleanDebtBody`, `cleanIcon`, `cleanInvitation`, `defaultInvitation`, `defaultAnswerFromStartDate`, `shapeDebtItem`, `DEFAULT_DEBTS`, cùng bộ đếm số lần sai. Tất cả đều có test `node:test`.

## 6. Giao diện

### 6.1 Hệ thống thiết kế "Giấy úa" (Faded Ledger)

Nguồn từ ui-ux-pro-max:
- Style "Vintage Analog / Retro Film": grain, màu bạc, tông sepia, chuyển cảnh bằng fade.
- Bảng màu nâu của "Diary & Journal App", làm trầm lại.
- Cặp font "Wedding/Romance": Great Vibes + Cormorant.

Database của skill không có bảng màu sepia, nên các token dưới đây là tự phối và đã kiểm tra tương phản:

| Token | Hex | Dùng cho | Tương phản |
|---|---|---|---|
| `ash` | `#100d0b` | nền trang | — |
| `soot` | `#1b1612` | nền khối | — |
| `faded` | `#cbb89a` | chữ chính trên nền tối | ≈ 9.6:1 |
| `dust` | `#9c8a72` | chữ phụ trên nền tối | ≈ 5.6:1 |
| `vellum` | `#efe5d2` | giấy thiệp, giấy nợ | — |
| `umber` | `#3e3025` | mực trên giấy | ≈ 10:1 |
| `seal` | `#7d2b22` | son đỏ: dấu CHƯA TRẢ, chữ 囍, tem sáp | ≈ 7.5:1 trên giấy |
| `foil` | `#a8864f` | viền nhũ vàng úa (chỉ trang trí) | — |

Hiệu ứng nền là lớp grain SVG `feTurbulence` (opacity 0.06) phủ cố định, kèm vignette. Không có tim bay, không có màu hồng.

### 6.2 Bố cục trang (cuộn dọc, cột giữa tối đa 3xl)

```
← Về lại                                             (link trên cùng bên trái)

        Có những thứ anh đã hứa trong lòng,
        nhưng không bao giờ trao được cho em.            (Mở đầu: từng dòng hiện chậm)

        ─── Tấm thiệp không bao giờ được gửi ───
        ┌──────── phong bì giấy, viền răng cưa ────────┐
        │                  ( 囍 )  ← tem sáp            │
        │                 Chạm để mở                    │
        └───────────────────────────────────────────────┘

        ─── Những món nợ ───
        [ Anh nợ em · 10 ] [ Em nợ anh · 0 ]              (tablist)
        ┌ GIẤY NỢ · Số 01 ────────┐ ┌ Số 02 ─────────┐
        │ ⛪ Anh nợ em:            │ │ ...             │
        │ một đám cưới            │ │                 │
        │ <đoạn kể>               │ │                 │
        │ Ngày lập  ·  Hạn trả: kiếp sau            │
        │          [CHƯA TRẢ]  Duy (chữ ký)         │
        └─────────────────────────┘ └─────────────────┘
        [ + Viết thêm một món nợ ]

        Tổng cộng 10 món nợ.
        Không món nào trả được.

        Đổi câu hỏi bí mật · Khoá trang này lại
```

### 6.3 Tấm thiệp cưới

Tham khảo xu hướng thiệp cưới 2026 (The Knot, Paperlust, Stationery HQ, Julia Kay Design): giấy can xếp lớp, tem sáp làm điểm nhấn chính, giấy bông viền răng cưa in letterpress, nhũ vàng úa. Kết hợp với bố cục thiệp Việt truyền thống: chữ Song Hỷ, hai cột Nhà trai / Nhà gái, "Trân trọng báo tin lễ thành hôn". Animation phong bì tham khảo các mẫu CodePen dạng "flap rotateX + letter translateY".

Các bước tương tác:
1. **Đóng:** phong bì màu `#e3d5bb` có viền răng cưa (mask), nắp tam giác, tem sáp màu `seal` có dập nổi chữ 囍. Nút thật là `<button>` có nhãn "Mở tấm thiệp cưới".
2. **Mở:** nắp xoay `rotateX(180deg)` trong 0.7s → thiệp trượt lên (`translateY`) trong 0.9s → phong bì mờ dần, thiệp ra giữa.
3. **Lớp giấy can:** lớp mờ (`backdrop-filter: blur` + nền trắng 55%) in tên "A & B" bằng Great Vibes. Nút "Nhấc lớp giấy" làm lớp này trượt lên và mờ đi.
4. **Thiệp chính:** giấy `vellum`, viền nhũ kép `foil`, mép răng cưa, chữ in kiểu letterpress (`text-shadow` lõm). Nội dung:
   - Chữ 囍 màu son.
   - Hai cột Nhà trai / Nhà gái.
   - "Trân trọng báo tin lễ thành hôn của con chúng tôi".
   - Hai tên viết bằng Great Vibes, kèm nhãn Chú rể / Cô dâu.
   - "Hôn lễ được cử hành vào" + `date_text` + `lunar_text`.
   - "Tại" + `place_text`.
   - `verse`, rồi `closing`.
   - Dấu chéo mờ: "THIỆP NÀY CHƯA TỪNG ĐƯỢC GỬI ĐI".
5. Nút "Sửa thiệp" chỉ hiện cho thành viên, mở modal.

Mặc định nội dung thiệp:
- Nhà trai: "Bố mẹ anh, những người em chưa kịp gặp".
- Nhà gái: "Bố mẹ em, những người anh chưa kịp thưa chuyện".
- Ngày: "Một ngày không có trên lịch". Âm lịch: "Nhằm ngày … tháng … năm …, để trống mãi mãi".
- Nơi: "Một nơi chỉ có trong những lần mình nói vu vơ".
- Lời thơ: "Mình đã đi cùng nhau một đoạn rất đẹp, chỉ là không tới được cuối đường."
- Lời kết: "Sự hiện diện của em là niềm vinh hạnh mà anh không bao giờ có được."

### 6.4 Giấy nợ

- Giấy `vellum`, mép trên có lỗ xé (radial-gradient), đánh số "Số 01".
- Icon lucide trong vòng tròn son mảnh.
- Tiêu đề "Anh nợ em:" (nhỏ) + `title` (Cormorant, cỡ lớn), rồi `body`.
- Dòng cuối: "Ngày lập dd/mm/yyyy · Hạn trả: kiếp sau", chữ ký Great Vibes là tên người viết.
- Dấu **CHƯA TRẢ**: viền kép màu son, xoay -12°, `mix-blend-mode: multiply`, có mask grain cho giống mực con dấu. Có `aria-label="Chưa trả"`.
- Người viết có hai nút "Sửa" và "Xoá" (Popconfirm), mỗi nút cao ≥ 44px.
- Modal viết hoặc sửa gồm: tiêu đề (≤ 80, có bộ đếm), đoạn kể (≤ 1200), chọn icon (radiogroup 11 icon, mỗi icon có nhãn).

### 6.5 Cổng câu hỏi

Đây là trạng thái của chính trang `/no` khi tài khoản chưa mở. Nền tối, câu hỏi ở giữa, một ô nhập có label và một nút "Mở". Trả lời sai thì báo lỗi ngay dưới ô, giữ nguyên chữ đã nhập. Bị khoá do sai nhiều thì ghi rõ số phút còn lại.

### 6.6 Lối vào từ FinalLetter

Dưới lá thư đã mở có thêm một dòng chữ nghiêng màu `text-dusk/60`: "Còn một điều anh chưa nói…" Bấm vào thì `navigate('/no')`. Dòng này vẫn đạt tối thiểu 3:1 vì là chữ lớn và cố ý mờ, đồng thời có focus ring.

## 7. Phần để người làm tự quyết

- Thời lượng animation cụ thể, trong khoảng 0.5–1.2s, vì trang này cần chậm.
- Lời của 10 món nợ mặc định: viết theo giọng của bạn nam, buồn, ngắn.
- Grid giấy nợ: 1 cột trên mobile, 2 cột từ `md`.

## 8. Kiểm thử

- `node:test` cho các hàm thuần trong `debtBook.js`: chuẩn hoá đáp án, hash, validate, shape, bộ đếm số lần sai.
- Test thật: Mongo local (docker) + backend local + FE dev, dùng Playwright để:
  - đăng nhập;
  - bấm lối vào và trả lời sai rồi đúng;
  - mở thiệp và nhấc lớp giấy can;
  - thêm, sửa, xoá món nợ;
  - đăng nhập tài khoản nữ để kiểm tra phía "Em nợ anh" và quyền sửa;
  - kiểm tra `Debt_page` bị từ chối khi chưa mở;
  - chụp màn hình ở 375px và 1280px.

## 1c. Thay đổi sau phản hồi (10/12/2026, lần 2)

- **Sáng hơn:** trang chuyển sang nền giấy kem (#f5efe4). Các token `ash/soot/faded/dust` được gán lại theo vai trò ngay trong `.debt-page`. Đo tương phản: chữ chính 11:1, chữ phụ 6:1, đỏ son 8:1. Chỉ phần V (Kiếp sau) tối lại, như đèn tắt sau buổi tiệc.
- **Ảnh thật** (Pexels, giấy phép dùng miễn phí), WebP trong `public/debt/`, ngả màu phim cũ:
  - váy bên cửa sổ (4374417);
  - vest trắng (13077053);
  - váy ren trên cửa gỗ chớp (26811968);
  - váy trắng đen (23020969).
  Các ảnh này thay hình vest và váy vẽ nét mảnh treo cạnh phong bì.
- **Nhiều nội dung hơn,** theo cấu trúc web cưới quen thuộc (ảnh đầu trang, trang phục, lịch trình), với bố cục kiểu tạp chí:
  - Hero: chữ bên trái, ảnh in viền trắng bên phải, kèm ba con số (món nợ / thiệp / lễ).
  - Phần I: Thiệp.
  - Phần II: Hai bộ đồ không ai mặc.
  - Phần III: Những lễ mình sẽ không có (dạm ngõ → tiệc cưới).
  - Phần IV: Sổ nợ.
  - Phần V: Kiếp sau.
- **Ngày lập** của mọi giấy nợ là 24/12/2026. Trang chính hiện nút vào `/no` chỉ đúng ngày 24/12/2026.
