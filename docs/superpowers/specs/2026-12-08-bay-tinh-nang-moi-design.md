# 7 tính năng mới cho Love Story: thiết kế

Ngày: 08/12/2026. Viết dựa trên code ở commit `38f82c5` và tài liệu [tổng quan dự án](../plans/2026-12-08-tong-quan-du-an.md).

## 1. Mục đích

Hiện tại web là nơi lưu kỷ niệm, có thêm điểm danh và note. Mục tiêu là cho hai người thêm lý do để ghé vào mỗi ngày (câu hỏi, cảm xúc), thêm thứ để cùng mong chờ (đếm ngược, thư hẹn giờ, danh sách điều muốn làm) và gợi lại kỷ niệm cũ ("ngày này tháng trước"). Kèm theo đó là khả năng mở web như một app và nhận thông báo.

Có một mốc gần: **24/12/2026 tròn 1 năm**, chỉ còn 16 ngày. Thư hẹn giờ là tính năng hợp nhất cho ngày đó nên được ưu tiên làm trước.

Ý tưởng được tham khảo từ: Paired (câu hỏi mỗi ngày, chỉ thấy câu trả lời của người kia sau khi mình đã trả lời), Together và Couple+ (cảm xúc mỗi ngày, đếm ngược), Sweet Us và My Love (danh sách điều muốn làm), Between (lịch và kỷ niệm).

## 2. Mục tiêu, không làm, phản mục tiêu

**Mục tiêu**
1. Cảm xúc hôm nay: chọn kèm lúc điểm danh, người kia thấy được.
2. Câu hỏi mỗi ngày: cả hai cùng trả lời một câu, chỉ thấy câu trả lời của người kia sau khi mình đã trả lời. Trả lời xong thì tính luôn là đã điểm danh.
3. Đếm ngược sự kiện: hai người tự thêm sự kiện, cộng với các mốc tự sinh (tròn tháng, tròn năm). Có mail nhắc trước.
4. Thư hẹn giờ: viết thư cho người kia và khoá lại tới ngày đã chọn. Đúng ngày thì mở được và có thông báo.
5. Danh sách điều muốn làm: làm xong một việc thì gắn ảnh vào, và có thể tự biến thành một chương kỷ niệm.
6. Ngày này tháng trước: hiện lại chương, note và câu trả lời có cùng ngày trong tháng ở các tháng trước.
7. PWA: cài web lên màn hình chính, giữ được khung giao diện khi mất mạng, nhận thông báo đẩy (Web Push).

**Không làm:** chat thời gian thực, chia sẻ vị trí, AI tư vấn, tính năng mạng xã hội, hỗ trợ nhiều cặp đôi (vẫn chỉ 1 tenant `lovestory`).

**Phản mục tiêu** (nếu xảy ra thì coi như làm hỏng, dù tính năng vẫn chạy):
- Lộ nội dung chưa tới lúc được xem: câu trả lời của người kia khi mình chưa trả lời, hoặc thư hẹn giờ chưa tới ngày mở. Nội dung bị lộ qua tab Network cũng tính là lộ.
- Bị spam: cùng một sự việc gửi mail hoặc thông báo nhiều lần.
- Trang chính nặng và chậm hơn rõ rệt trên điện thoại. Mọi section mới đều phải lazy-load.
- Làm hỏng chuỗi điểm danh hiện có, hoặc làm sai dữ liệu 345 ngày đã seed.

## 3. Ràng buộc

- Backend chạy trên Render free nên có thể đang ngủ. Không có hàng đợi, không có worker riêng. Mọi việc định kỳ chạy qua endpoint cron (GitHub Actions) và CronJob trong tiến trình. Việc nào cũng phải chạy lại nhiều lần được mà không sinh trùng.
- `autoIndex` tắt ở production, nên mỗi collection mới phải tự gọi `createIndexes()` lúc khởi động.
- "Ngày" luôn tính theo `Asia/Ho_Chi_Minh` ở server (`graphql/utils/coupleDate.js`). Không tin giờ trên máy người dùng.
- Repo public nên mọi secret (VAPID, email) đều đặt qua env, khai trong `render.yaml` với `sync: false`.
- Giao diện giữ nguyên design system "Midnight Rose" trong `love-story/src/styles/index.css`. Không thêm màu ngoài token có sẵn, trừ các màu riêng của cảm xúc nêu ở mục 6.
- Chỉ có 2 người dùng thật là `male` và `female`. Tài khoản có `partner = ''` chỉ được xem, không được ghi.

## 4. Các cách làm đã cân nhắc

**A. Mỗi tính năng tự làm mọi thứ của nó**, tức là tự gửi mail, tự có cron riêng.
Nhanh lúc đầu. Nhưng khi tới PWA thì phải sửa lại 5 chỗ để gắn thông báo đẩy, và khó chống gửi trùng một cách thống nhất.

**B. Làm phần nền chung trước** (dịch vụ thông báo `notify`, việc chạy hằng ngày `dailyJobs`, mẫu mail chung, test runner), rồi mới làm 7 tính năng dựa trên phần nền đó. ✅ **Chọn cách này.**
Tốn thêm khoảng nửa ngày lúc đầu. Đổi lại, thông báo đẩy ở Phase 7 chỉ phải sửa đúng một chỗ, và mọi việc chạy hằng ngày dùng chung một cơ chế chống gửi trùng.

**C. Chuyển sang realtime** (WebSocket hoặc SSE) thay cho poll 30 giây.
Không hợp với Render free, vì backend ngủ thì kết nối bị đứt, mà lợi ích lại nhỏ với 2 người dùng. Loại.

Bạn đã giao phần chọn cách làm cho tôi ("lên plan chi tiết 7 chức năng mới"), nên B là lựa chọn của tôi.

## 5. Kiến trúc

```
backend/
  services/notify.js         notifyPartner(tenant, partner, {mail, push}): gửi mail theo partner (+ push từ Phase 7)
  services/mailTemplate.js   mailLayout({...}): khung HTML dùng chung cho mọi mail
  services/dailyJobs.js      runDailyJobs(): nhắc điểm danh + mở thư hẹn giờ + nhắc sự kiện
  data/dailyQuestions.js     ngân hàng câu hỏi (≥150 câu)
  graphql/schema/            DailyQuestions.*, CoupleEvents.*, TimeCapsules.*, BucketList.*, OnThisDay.*, Push.*
  models/schemas/            T2007_DailyAnswers, T2008_CoupleEvents, T2009_TimeCapsules, T2010_BucketItems, T2011_PushSubscriptions
  seed/ensureIndexes.js      createIndexes cho mọi collection T2xxx
  test/                      node:test
love-story/src/
  components/today/          OnThisDay.jsx, UpcomingEvents.jsx, EventEditor.jsx
  components/daily/          MoodPicker.jsx, DailyQuestionCard.jsx, AnswerHistory.jsx
  components/capsules/       TimeCapsules.jsx, CapsuleWriter.jsx, CapsuleLetter.jsx
  components/bucket/         BucketList.jsx, BucketCompleteModal.jsx
  components/pwa/            InstallPrompt.jsx, NotificationToggle.jsx
  data/dailyMoodMeta.js      6 cảm xúc: key, nhãn, icon lucide, màu
  hooks/useResource.js       tải và tải lại dữ liệu cho các section không cần poll
  sw.js                      service worker (precache + push + notificationclick)
```

**Mail theo người nhận:** `female` → `REMINDER_TO`, `male` → `NOTIFY_TO`. Hai biến env này đã có sẵn.

**Việc chạy hằng ngày:** GitHub Actions gọi `POST /cron/checkin-reminder` hai lần mỗi ngày.
- Lần 08:00 giờ VN (01:00 UTC) là lần mới thêm, để mở thư hẹn giờ và nhắc sự kiện cho kịp buổi sáng.
- Lần 18:00 giờ VN (11:00 UTC) là lịch hiện có, để nhắc điểm danh.

Cả hai lần đều gọi `runDailyJobs()`, và mỗi việc con tự quyết định có chạy hay không. CronJob trong server chạy thêm vào `0 */15 8-23 * * *` để dự phòng. Việc nào cũng chống gửi trùng bằng một cập nhật atomic "nhận phần" trước khi gửi, giống cách `last_reminder_date` đang làm.

**Trang chính sau khi thêm:**

```
HomeIntro
TodayStrip ── OnThisDay | UpcomingEvents        (mới, ngay dưới intro, không cần link trên nav)
DailyCheckIn ─ TodayCard(+MoodPicker) | DailyQuestionCard ; YearProgress ; HeartCalendar
StoryEngine → TimelineMap → UnlockSystem → MemoryGallery
BucketList                                      (mới, id="bucket", nav "Ước mơ")
ScrollDepthUnlocker → ChatReplay → SharedNotes
TimeCapsules                                    (mới, id="capsules", nav "Thư hẹn giờ")
FinalLetter
```

Thanh nav hiện có 7 mục, thêm 2 là thành 9. Trên desktop, nav chỉ hiện 6 mục đầu, phần còn lại gom vào nút "Thêm" (theo quy tắc nav-hierarchy của ui-ux-pro-max: không để nav quá tải). Trên mobile vẫn dùng menu dạng danh sách như hiện tại.

## 6. Thiết kế từng tính năng

Phần giao diện đi theo ui-ux-pro-max, dựa trên design system "Midnight Rose" có sẵn. Các quy tắc áp dụng cho mọi tính năng:
- Nút bấm tối thiểu 44×44px.
- Dùng icon lucide (SVG), không dùng emoji làm icon.
- Không dùng màu làm tín hiệu duy nhất: luôn kèm icon hoặc chữ.
- Trạng thái thay đổi bất đồng bộ được thông báo bằng `role="status"` kèm câu có ngữ cảnh đầy đủ.
- Lỗi phải hiện ngay trong khung và đứng yên, không dùng toast tự tắt.
- Có empty state kèm hành động gợi ý.
- Tôn trọng `prefers-reduced-motion` thông qua `MotionConfig` và lớp `lite-mode` có sẵn.
- Chừa sẵn chỗ cho nội dung tải bất đồng bộ để không bị nhảy layout (CLS < 0.1).

Cơ sở dữ liệu của ui-ux-pro-max không có mục nào cho PWA hay bộ chọn cảm xúc. Hai phần đó theo quy tắc mặc định của skill (mục 1, 2, 4 trong bảng ưu tiên).

### 6.1 Cảm xúc hôm nay

- **Dữ liệu:** thêm trường `mood` vào `CheckIns`, nhận một trong `''|happy|loving|calm|tired|sad|missing`.
  - `CheckIn_today(mood: String)`: tham số tuỳ chọn. Nếu bản ghi hôm nay đã có thì `$set` mood.
  - `CheckIn_set_mood(mood: String!)`: đổi cảm xúc của hôm nay. Nếu chưa điểm danh thì tính luôn là điểm danh.
  - `CheckInDay` có thêm `male_mood` và `female_mood`. `CheckInStatus` có thêm `today_male_mood` và `today_female_mood`.
- **Giao diện:** TodayCard có thêm một hàng 6 nút (radiogroup). Mỗi nút gồm icon và nhãn bên dưới, kích thước 56×64. Nút điểm danh vẫn bấm được khi chưa chọn cảm xúc. Trong phần trạng thái của từng người, hiện icon và chữ cảm xúc của họ. Trên lịch tim, ô ngày không đổi hình dạng mà chỉ thêm cảm xúc vào `title`/`aria-label` (vd. "05/12/2026: cả hai đã điểm danh · Anh: vui · Em: nhớ nhau").

```
┌ Hôm nay · Thứ Ba 08/12 ───────────────────────┐
│ Hôm nay em thấy thế nào?                       │
│ [☺ Vui] [♥ Yêu] [❀ Bình yên] [▭ Mệt] [☂ Buồn] [✉ Nhớ] │
│                                                │
│ Anh  ● đã điểm danh · ☺ Vui                    │
│ Em   ○ chưa                                    │
│             [ ♥ Điểm danh với anh ]            │
└────────────────────────────────────────────────┘
```

| key | nhãn | icon lucide | màu (chữ trên nền tối, ≥4.5:1) |
|---|---|---|---|
| happy | Vui | `Smile` | `text-amber-300` |
| loving | Yêu | `Heart` | `text-rose-400` |
| calm | Bình yên | `Leaf` | `text-emerald-300` |
| tired | Mệt | `BatteryLow` | `text-mist` |
| sad | Buồn | `CloudRain` | `text-sky-300` |
| missing | Nhớ nhau | `MessageCircleHeart` | `text-violet-300` |

### 6.2 Câu hỏi mỗi ngày

- **Ngân hàng câu hỏi:** `backend/data/dailyQuestions.js` chứa từ 150 câu tiếng Việt, chia theo nhóm kỷ niệm, ước mơ, hiểu nhau, vui vẻ, sâu lắng.
  - Câu hỏi của một ngày là `QUESTIONS[(daysSince(EPOCH='2025-12-24', today)) % N]`. Cách chọn tất định, nên cả hai người luôn thấy cùng một câu, kể cả khi server khởi động lại.
- **Collection `daily-answers`:** gồm `{date, partner, user_id, answer (≤500), created_at, updated_at}`, unique theo `(date, partner)`.
- **API:**
  - `Daily_question`: trả `{date, question, my_answer, partner_answered, partner_answer}`. **`partner_answer` chỉ có giá trị khi `my_answer` đã có**, việc này do server quyết định.
  - `DailyAnswer_submit(answer)`: upsert câu trả lời của hôm nay, đồng thời upsert check-in hôm nay. Chỉ sửa được câu trả lời của chính ngày hôm nay.
  - `Daily_answers_history(before: String, limit: Int = 20)`: trả các ngày đã qua, kèm câu hỏi và câu trả lời của cả hai. Các ngày đã qua thì xem được cả hai câu, kể cả khi hôm đó mình không trả lời.
- **Thông báo:** người kia trả lời xong thì đẩy thông báo "Em đã trả lời câu hỏi hôm nay", chỉ có từ Phase 7. Không gửi mail để tránh spam.
- **Giao diện:** `DailyQuestionCard` nằm cạnh TodayCard (2 cột ở `lg`, 1 cột trên mobile). Có 4 trạng thái:
  1. Chưa trả lời: textarea, bộ đếm ký tự, nút "Gửi câu trả lời". Thẻ của người kia bị làm mờ (blur) với dòng "Trả lời để xem em nói gì" hoặc "Em chưa trả lời".
  2. Đã trả lời, người kia chưa: hiện câu của mình và nút sửa; thẻ người kia ghi "Đang chờ em…".
  3. Cả hai đã trả lời: hai thẻ giấy (`.paper`) đặt cạnh nhau, có hiệu ứng lật khi mở lần đầu (tắt nếu bật reduced-motion).
  4. Link "Sổ câu trả lời": mở Drawer liệt kê theo ngày, cuộn tới cuối thì tải thêm.

```
┌ Câu hỏi hôm nay ──────────────────────────────┐
│ "Món ăn nào làm em nhớ tới anh nhất?"          │
│ ┌ Anh ─────────────┐ ┌ Em ───────────────────┐ │
│ │ Bún bò hôm ở…    │ │ ░░░░░░░░░░░░░░░░░░░░ │ │
│ │          [Sửa]   │ │ Trả lời để xem em nói gì│ │
│ └──────────────────┘ └───────────────────────┘ │
│                         Sổ câu trả lời →        │
└────────────────────────────────────────────────┘
```

### 6.3 Đếm ngược sự kiện

- **Collection `couple-events`:** gồm `{title (≤80), date 'YYYY-MM-DD', kind: date|trip|birthday|anniversary|other, repeat_yearly: Boolean, remind_days_before: 0|1|3|7 (mặc định 1), last_reminded_for: String, created_by, is_delete}`.
- **Mốc tự sinh** (không lưu DB, tính từ `settings.start_date`):
  - mốc "tròn N tháng yêu" kế tiếp (ngày trong tháng bị giới hạn bởi số ngày của tháng đó);
  - mốc "Kỷ niệm N năm" kế tiếp.
  - Các mốc này có `auto: true`, không sửa được và không gửi mail nhắc riêng.
- **API:**
  - `Couple_events_upcoming(limit: Int = 6)`: trả `[{_id, title, kind, date (lần xảy ra kế tiếp), days_left, auto, repeat_yearly, remind_days_before}]`, sắp theo `days_left`. Sự kiện một lần đã qua thì không trả.
  - `CoupleEvent_create`, `CoupleEvent_update`, `CoupleEvent_delete`: cả hai người đều sửa và xoá được mọi sự kiện.
- **Nhắc:** `dailyJobs` gửi mail cho cả hai khi `days_left == remind_days_before`. Chống trùng bằng `last_reminded_for = <ngày xảy ra>`. Riêng `days_left == 0` thì gửi thêm mail "Hôm nay là …", dùng khoá chống trùng `<ngày>#0`.
- **Giao diện** (`UpcomingEvents` nằm trong TodayStrip):
  - Thẻ chính là sự kiện gần nhất: số ngày còn lại thật to (font-display), tên sự kiện, ngày, icon theo loại. Nếu là hôm nay thì ghi "Là hôm nay!" và có nhịp tim nhẹ, tắt khi bật reduced-motion.
  - Bên dưới là danh sách nhỏ 2–5 sự kiện tiếp theo.
  - Nút "+ Thêm" mở `EventEditor` (Modal antd với các trường: tên, ngày qua DatePicker, loại dạng chip, lặp lại hằng năm qua Switch, nhắc trước dạng Segmented 0/1/3/7).
  - Số ngày chỉ cập nhật khi tải lại dữ liệu, nên không cần live region.

```
┌ Sắp tới ─────────────────────────┐
│   16  ngày                        │
│   Kỷ niệm 1 năm · 24/12          │
│ ──────────────────────────────── │
│ ✈ Đi Đà Lạt        · 20 ngày     │
│ 🎂(Cake) Sinh nhật em · 41 ngày   │
│                       [+ Thêm]    │
└──────────────────────────────────┘
```

### 6.4 Thư hẹn giờ

- **Collection `time-capsules`:** gồm `{title (≤80), content (≤5000), author_id, author_partner, author_name, open_at 'YYYY-MM-DD', opened_notified: Boolean, read_by: [partner], is_delete}`.
- **Quy tắc xem**, do server quyết định trong `Time_capsules`:
  - Thư chưa tới ngày mở (`today < open_at`): người viết xem được đầy đủ, sửa và xoá được. Người nhận chỉ thấy `{_id, title, author_name, open_at, days_left, locked: true}`, còn `content` là `null`.
  - Thư đã tới ngày mở: cả hai đều xem được. Từ lúc này không sửa được nữa. Người viết vẫn xoá mềm được.
- **API:** `Time_capsules`, `TimeCapsule_create`, `TimeCapsule_update` (chỉ người viết, chỉ khi thư còn khoá), `TimeCapsule_delete` (chỉ người viết), `TimeCapsule_mark_read` (người nhận bấm mở).
- **Mở thư:** `dailyJobs` tìm các thư có `open_at <= today` và `opened_notified != true`. Mỗi thư được "nhận phần" bằng một cập nhật atomic, rồi gửi mail cho người nhận ("Có một lá thư anh viết từ 08/12 vừa mở"), kèm push từ Phase 7.
- **Giao diện** (section `capsules`, tiêu đề "Thư hẹn giờ"):
  - Lưới phong bì. Phong bì còn khoá có con dấu sáp màu gold, icon `Lock`, dòng "Mở vào 24/12/2026 · còn 16 ngày", và không bấm được (chỉ có tooltip).
  - Phong bì đã mở hoặc chưa đọc có nhãn "Mới" kèm chấm (có cả chữ, không chỉ màu). Bấm vào thì mở `CapsuleLetter`: thư trên nền giấy `.paper`, phong bì mở ra rồi thư trượt lên (tắt khi bật reduced-motion).
  - Nút "Viết thư hẹn giờ" mở `CapsuleWriter` (Modal), gồm:
    - tiêu đề;
    - nội dung, dùng textarea font serif;
    - ngày mở: chip nhanh "Kỷ niệm 1 năm (24/12)" (lấy từ mốc tự sinh), "1 tháng nữa", "6 tháng nữa", hoặc tự chọn ngày qua DatePicker, ngày sớm nhất là ngày mai.
  - Empty state: "Chưa có lá thư nào. Viết một lá cho ngày kỷ niệm 1 năm nhé?", kèm nút.

```
┌───────┐ ┌───────┐ ┌───────┐
│  ✉ 🔒 │ │  ✉ ●Mới│ │  ✉    │
│"Gửi em│ │"Một năm│ │"Tháng │
│ 1 năm"│ │ rồi đó"│ │ đầu"  │
│24/12 ·│ │ Đã mở  │ │ Đã đọc│
│còn 16 │ │        │ │       │
└───────┘ └───────┘ └───────┘
          [ ✎ Viết thư hẹn giờ ]
```

### 6.5 Danh sách điều muốn làm

- **Collection `bucket-items`:** gồm `{title (≤120), category: travel|food|experience|home|other, created_by, done: Boolean, done_at 'YYYY-MM-DD', done_photo (UploadFiles id), done_note (≤500), chapter_id, sort_order, is_delete}`.
- **API:**
  - `Bucket_items`: trả `{items, total, done_count}`.
  - `BucketItem_create`, `BucketItem_update`, `BucketItem_delete`.
  - `BucketItem_complete(_id, done_at, photo, note, make_chapter: Boolean)`: nếu `make_chapter` là true thì tạo `StoryChapter` với `{date: dd/MM/yyyy, title, content: note || title, mood: 'happy', image: photo}`, ghi `chapter_id` lại, rồi trả `{item, chapter}`.
  - `BucketItem_uncomplete(_id)`: không xoá chương đã tạo.
- **Giao diện** (section `bucket`, tiêu đề "Những điều muốn làm cùng nhau"):
  - Thanh tiến độ "12 / 40 điều đã làm", có `role="progressbar"`.
  - Tabs "Chưa làm" và "Đã làm", cùng chip lọc theo loại.
  - Ô thêm nhanh ngay trên đầu danh sách: gõ rồi Enter.
  - Mỗi dòng "chưa làm" gồm: checkbox tròn 44px, tiêu đề, chip loại, menu (sửa, xoá).
  - Bấm checkbox thì mở `BucketCompleteModal` gồm: ngày (mặc định hôm nay), ảnh (`ImagePickerField` có sẵn), ghi chú, và Switch "Thêm thành chương kỷ niệm" (tự bật khi có ảnh).
  - Tab "Đã làm" hiển thị dạng polaroid: ảnh, tiêu đề, ngày, và link "Xem chương" nếu có chương kỷ niệm.
  - Empty state: 12 chip gợi ý (vd. "Ngắm bình minh cùng nhau", "Nấu một bữa cho nhau", "Đi Đà Lạt"). Bấm một chip là thêm ngay việc đó.
  - Sau khi tạo chương, gọi `LoveStoryDataProvider.addStoryLocal(chapter)` để chương hiện ngay trong StoryEngine.

```
Những điều muốn làm cùng nhau
▓▓▓▓▓▓░░░░░░░░  12 / 40 điều đã làm
[ Chưa làm ] [ Đã làm ]     (Tất cả)(Du lịch)(Ăn uống)…
┌ + Thêm điều muốn làm… ──────────────────[Thêm]┐
│ ◯  Ngắm bình minh ở Vũng Tàu   (Du lịch)   ⋯ │
│ ◯  Học nấu phở cùng nhau        (Ăn uống)   ⋯ │
└───────────────────────────────────────────────┘
```

### 6.6 Ngày này tháng trước

- **API:** `On_this_day` trả về tối đa 6 mục `[{kind: chapter|note|answer, ref_id, date 'YYYY-MM-DD', months_ago, title, excerpt (≤160), image: File}]`, sắp theo `months_ago` tăng dần.
- **Quy tắc khớp ngày** nằm trong hàm thuần `matchesOnThisDay(dateKey, todayKey)`:
  - cùng ngày trong tháng ở một tháng trước đó, không tính hôm nay;
  - nếu hôm nay là ngày cuối tháng thì khớp thêm mọi ngày lớn hơn trong các tháng trước (vd. hôm nay 28/02 thì khớp cả 29, 30, 31).
- **Nguồn dữ liệu:**
  - Chương kỷ niệm: `date` dạng `DD/MM/YYYY`. Bỏ qua chương có ngày không đọc được (vd. `???`) và chương `locked`.
  - Note: lấy theo `created_at`, quy về giờ VN.
  - Câu trả lời: chỉ lấy ngày mà cả hai đều đã trả lời.
- **Giao diện** (`OnThisDay`, trong TodayStrip, tự ẩn khi không có gì):
  - Tiêu đề "Ngày này…" kèm nhãn "1 tháng trước" hoặc "Tròn 6 tháng trước".
  - Một thẻ chính, kèm nút trước/sau nếu có nhiều mục (nút 44px, có `aria-label` "Kỷ niệm trước" / "Kỷ niệm sau").
  - Chương thì có ảnh nhỏ và tiêu đề; bấm vào mở `StoryViewer` đúng chương đó (tìm index theo `_id`).
  - Note thì hiện trích dẫn kiểu giấy note.
  - Câu trả lời thì hiện câu hỏi và hai câu trả lời rút gọn.

### 6.7 PWA và thông báo đẩy

- **Cài đặt:**
  - Dùng `vite-plugin-pwa` (devDependency) với `strategies: 'injectManifest'`, `srcDir: 'src'`, `filename: 'sw.js'`, `registerType: 'autoUpdate'`.
  - Manifest: `name` "Chuyện Tình Của Chúng Mình", `short_name` "Love Story", `start_url` './', `scope` './', `display` 'standalone', `background_color` và `theme_color` '#0d0a10'.
  - Icon 192, 512 và 512-maskable, sinh từ `public/favicon.svg` bằng `@vite-pwa/assets-generator` (devDependency), lưu vào `public/`.
- **Cache:**
  - Precache phần khung app.
  - Font Google và ảnh Cloudinary dùng `CacheFirst`, giữ 30 ngày, tối đa 200 mục.
  - **Không cache `/graphql`, `/upload`, `/load-file`.**
- **Thông báo đẩy:**
  - Backend thêm dependency `web-push` và các env `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:`).
  - Collection `push-subscriptions` gồm `{user_id, partner, endpoint (unique), keys {p256dh, auth}, user_agent}`.
  - API: `Push_public_key`, `PushSubscription_save(endpoint, p256dh, auth)`, `PushSubscription_remove(endpoint)`.
  - `notify.js` gửi push tới mọi subscription của partner nhận. Subscription nào trả 404 hoặc 410 thì bị xoá.
  - Payload là `{title, body, url, tag}`. Khi người dùng bấm thông báo, mở hoặc focus tab tại `url` (vd. `./#/home` kèm anchor section).
- **Khi nào gửi push:**
  - người kia điểm danh;
  - người kia trả lời câu hỏi hôm nay;
  - có note mới (cả hai chiều);
  - thư hẹn giờ được mở;
  - nhắc sự kiện;
  - nhắc điểm danh lúc 18:00.
  - Mail vẫn giữ như hiện tại cho: nhắc điểm danh, note của nữ, thư hẹn giờ mở, nhắc sự kiện.
- **Giao diện:**
  - `InstallPrompt`: trên Android/Chrome, nghe sự kiện `beforeinstallprompt` rồi hiện một banner nhỏ ở đáy, đóng được, và chỉ hiện lại sau 14 ngày (lưu trong localStorage). Trên iOS Safari (chưa ở chế độ standalone), hiện hướng dẫn "Bấm Chia sẻ → Thêm vào MH chính" trong SettingsPanel.
  - `NotificationToggle` trong SettingsPanel: Switch "Thông báo trên máy này". Chỉ xin quyền thông báo khi người dùng bấm. Nếu bị từ chối thì ghi rõ cách bật lại trong cài đặt trình duyệt. Trên iOS mà chưa cài app thì ghi "Cài web lên màn hình chính trước để nhận thông báo".

## 7. Biến env mới

| Biến | Nơi | Ghi chú |
|---|---|---|
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Render (`sync: false`) | sinh bằng `npx web-push generate-vapid-keys` |
| (không đổi) `REMINDER_TO`, `NOTIFY_TO` | Render | giờ dùng làm mail theo partner: nữ / nam |

GitHub workflow `checkin-reminder.yml` thêm lịch `0 1 * * *`.

## 8. Thứ tự làm (đã quyết định)

Phase 0 (nền chung) → **Phase 1: Thư hẹn giờ** (cần xong trước 24/12) → 2: Cảm xúc → 3: Câu hỏi mỗi ngày → 4: Đếm ngược → 5: Ngày này tháng trước → 6: Danh sách điều muốn làm → 7: PWA và thông báo đẩy.

Mỗi phase deploy riêng được và không phụ thuộc phase sau.

## 9. Để lại cho người làm

- Nội dung cụ thể của 150 câu hỏi và 12 gợi ý cho danh sách điều muốn làm. Viết bằng tiếng Việt, giọng ấm áp, không sến quá, không đụng chuyện nhạy cảm.
- Chi tiết animation, miễn là dùng `ease-out-soft`, kéo dài 200–700ms, và tắt được khi bật reduced-motion.
- Cách chia nhỏ component bên trong mỗi file, miễn là mỗi section được lazy-load từ `Experience.jsx`.
