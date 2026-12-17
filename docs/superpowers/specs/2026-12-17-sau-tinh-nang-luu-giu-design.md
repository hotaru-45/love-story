# Sáu tính năng "lưu giữ" + vá bảo mật: thiết kế

Ngày: 17/12/2026. Viết dựa trên code ở commit `ad83ff8` (cộng 3 sửa lint chưa commit). Đã được duyệt trong hội thoại.

## 1. Mục đích

Web đã có gần đủ những gì các app couple thương mại bán (câu hỏi mỗi ngày, mood, chuỗi, đếm ngược, thư hẹn giờ, bucket list, push). Đợt này thêm những thứ hợp với chất **lưu giữ** của web: một bản tổng kết một năm, cách "chạm" nhau nhẹ nhàng mỗi ngày, giọng nói, nơi chốn, và một bản lưu trữ sống lâu hơn server free. Đồng thời vá hai lỗ bảo mật vì repo public.

Nguồn tham khảo: Paired/Bond (đoán câu trả lời, quiz), Coupl/Hunny/LoveWidgets (ping, chạm), Spotify Wrapped (tổng kết dạng story).

## 2. Mục tiêu, không làm, phản mục tiêu

**Mục tiêu**
0. Vá bảo mật: bỏ mật khẩu cứng `123456`, API public không trả `anniversary_password`.
1. **Một năm của mình** (`/#/nam-cua-minh`): story slide toàn màn hình tổng kết từ `start_date` tới hôm nay.
2. **Ping**: 4 loại (ôm, hôn, nhớ, chúc ngủ ngon) gửi push cho người kia, có chống spam, có bộ đếm hôm nay.
3. **Đoán câu trả lời**: đoán câu của người kia trước khi xem; người bị đoán chấm; ra tỉ lệ "hiểu nhau".
4. **Bản đồ những nơi đã đi**: ghim chương lên bản đồ, section bản đồ trên trang chính.
5. **Ghi âm**: thu giọng ≤ 3 phút gắn vào chương (thay nút giả) và thư hẹn giờ.
6. **Xuất lưu trữ**: một file `.html` tự chứa (ảnh, âm thanh nhúng base64), mở offline.

**Không làm:** widget màn hình chính, chat realtime, AI, chia sẻ vị trí, sửa logic điểm danh/chuỗi cũ.

**Phản mục tiêu**
- Làm hỏng tính năng đang chạy hoặc dữ liệu cũ (345 ngày seed, sổ câu trả lời, sổ nợ).
- Lộ thứ chưa tới lúc: lời đoán/câu trả lời của người kia trước khi mình trả lời; thư hẹn giờ (kể cả file ghi âm) chưa tới ngày; sổ nợ của tài khoản chưa mở cổng; tài khoản nào được `auto_check_in`.
- Spam: ping không giới hạn.
- Trang chính nặng hơn rõ rệt: mọi thứ mới lazy-load; Leaflet chỉ tải khi section bản đồ gần vào màn hình.

## 3. Ràng buộc (giữ quy ước có sẵn)

- Resolver bọc `[auth.check_tenant(), auth.authentication()]` qua `composeResolvers`; ghi dữ liệu qua `getMemberOrThrow` (tài khoản `love` chỉ đọc).
- Collection mới: schema `models/schemas/T20xx_*.js`, đăng ký trong `models/index.js`, thêm vào `MODEL_NAMES` của `seed/ensureIndexes.js`.
- Field mới trên collection cũ luôn có `default` → bản ghi cũ đọc ra như trước.
- Ngày theo `Asia/Ho_Chi_Minh` qua `graphql/utils/coupleDate.js`.
- Logic thuần tách ra `graphql/utils/*.js` để test bằng `node:test` (không nạp mongoose).
- FE: design system Midnight Rose (`styles/index.css`): token `night/plum/blush/mist/dusk/gold/paper/ink`, class `surface`, `paper`, `btn-primary`, `btn-ghost`, `field`. Không thêm màu ngoài token. Icon lucide, không emoji làm icon.
- Tôn trọng `prefers-reduced-motion` (MotionConfig có sẵn) và `lite-mode`.
- Mỗi phần: `npm test` (backend) + `eslint .` + `vite build` (FE) phải sạch trước khi sang phần sau.

## 4. Các cách làm đã cân nhắc

- **Chung:** A. mỗi tính năng là một module độc lập (schema/route/component riêng), chỉ chạm code cũ ở điểm nối nhỏ. ✅ Chọn, vì yêu cầu số một là không làm hỏng cái đang có. B. Gộp vào `DailyProvider`/`LoveStory_page` cho ít request: loại, vì đụng vào luồng poll 30 giây đang chạy ổn.
- **Wrapped:** tổng hợp ở server một query (✅, dữ liệu nằm rải ở 8 collection, client không có quyền đọc hết) so với ghép ở client từ các query sẵn có (nhiều request, lộ logic).
- **Bản đồ:** Leaflet + tile CARTO Dark Matter (miễn phí, không cần key, hợp nền tối) ✅; Google/Mapbox cần key; ảnh bản đồ vẽ tay thì không chấm được toạ độ.
- **Xuất lưu trữ:** một file HTML tự chứa dựng ở client ✅ (không thêm thư viện, mở được mọi nơi); ZIP cần JSZip; PDF mất âm thanh và nặng.
- **Ghi âm:** MediaRecorder (webm/opus, Safari mp4) → `/upload` sẵn có, Cloudinary đổi sang `auto/upload` ✅.

## 5. Thiết kế chi tiết

### 5.0 Vá bảo mật
- `server.js#seedCoupleAccount`: bỏ hằng `'123456'`; chỉ tạo user `love` khi có `process.env.VIEWER_PASSWORD`, không có thì log và bỏ qua. User đã có trong DB không bị đụng. Khai báo `VIEWER_PASSWORD` (`sync: false`) trong `render.yaml`, `ex.env`.
- `LoveStory_public_settings` (type `LoveStoryPublicSettings`) bỏ field `anniversary_password`; FE `PUBLIC_SETTINGS_QUERY` bỏ theo. Type đầy đủ sau đăng nhập giữ nguyên.

### 5.1 Một năm của mình
**API** `Wrapped_summary: WrappedSummary` (chỉ đọc, cần đăng nhập):
```
male_name female_name start_date today days_together
checkin_full_days checkin_best_streak
moods_male: [MoodCount] moods_female: [MoodCount]   # {mood, count}, giảm dần, bỏ ''
answers_both_days answers_total
favorite_answer: {date question male_answer female_answer}   # ngày cả hai trả lời, tổng độ dài lớn nhất
notes_count notes_by_male notes_by_female
photos_count chapters_count chat_count
bucket_done bucket_total
capsules_count pings_total guess_rate   # guess_rate: null nếu chưa có lượt chấm
top_month: {month(yyyy-MM), count}      # tháng có nhiều chương+note+ảnh+bucket xong nhất
places_count
```
Tính toán thuần trong `graphql/utils/wrapped.js` (`buildWrapped(raw, today)`), resolver chỉ gom dữ liệu thô. Chỉ đếm bản ghi `is_delete != true`. Không trả gì liên quan `auto_check_in`.

**FE** route `/#/nam-cua-minh` (lazy, bọc auth như `/hoi-dap`). Trang `pages/Wrapped/`:
- Story 9 slide: mở đầu (tên hai người), số ngày bên nhau (đếm lên), điểm danh + chuỗi, mood mỗi người, câu trả lời đáng nhớ (giấy `paper`), những con số (ảnh/chương/note/chat), bucket + nơi đã đi, tháng rực rỡ nhất, kết (cảm ơn + nút về trang chính).
- Thanh tiến trình phân đoạn ở trên (kiểu story), tự chạy 6 giây/slide, chạm trái/phải hoặc phím ←/→ để lùi/tới, giữ để tạm dừng, nút đóng 44×44 có `aria-label`. `touch-action: manipulation`.
- Mỗi slide chỉ 1–2 phần tử chuyển động; reduced motion thì số hiện ngay, không tự chạy.
- Số định dạng `toLocaleString('vi-VN')`. Slide thiếu dữ liệu (vd. chưa có câu trả lời chung) thì bỏ qua.
- Lối vào: thẻ trong `TodayStrip` ("Một năm của mình", icon `Sparkles`) link tới route.

### 5.2 Ping
**Collection** `pings` (`T2014_Pings`): `{from_partner, to_partner, kind: hug|kiss|miss|goodnight, date (yyyy-MM-dd VN), seen: Boolean}` + timestamps. Index `{to_partner:1, date:1}`, `{from_partner:1, created_at:-1}`.

**API**
- `Ping_send(kind!): PingStatus`: `getMemberOrThrow`; giới hạn: lượt gần nhất của mình cách < 30 giây → lỗi "Từ từ thôi…"; ≥ 20 lượt trong ngày → lỗi. Tạo bản ghi, rồi `notifyPartner(tenant, other, { push: {title, body, tag:'ping', url: siteUrl('#ping')} })` ở nền (không chờ, không throw). Không gửi mail.
- `Ping_status: PingStatus` = `{sent_today: [{kind,count}], received_today: [{kind,count}], unseen: Int, last_received_at}`.
- `Ping_mark_seen: PingStatus` đánh dấu đã thấy các ping tới mình.
- Logic thuần (`graphql/utils/ping.js`): `PING_KINDS`, `checkPingLimit(lastAt, countToday, now)`, `pingCopy(kind, fromName)`, `summarizePings(rows)`.

**FE** `components/ping/PingBar.jsx`, đặt trong `TodayStrip` (cột full width dưới cùng): 4 nút tròn 56px (Heart/HandHeart… lucide), nhãn chữ bên dưới, bấm có scale + vibrate(10) nếu có; dòng trạng thái "Hôm nay {tên} gửi bạn 3 cái ôm" (`role="status"`). Lỗi giới hạn hiện inline. Tài khoản xem thì nút disabled kèm giải thích. Mở trang có `unseen > 0` thì hiện một lớp trái tim nhỏ rơi ngắn (bỏ qua khi reduced motion) rồi gọi `Ping_mark_seen`. `id="ping"` để link push cuộn tới.

### 5.3 Đoán câu trả lời
**Field mới trên `daily-answers`** (bản ghi của người đoán): `guess: String (≤500, default '')`, `guess_score: String enum ['', 'right','close','wrong'] default ''`.

**API**
- `DailyQuestion` thêm: `my_guess`, `my_guess_score`, `partner_guess` (lời người kia đoán về mình), `partner_guess_score`, `can_guess: Boolean`.
- Quy tắc (thuần, `graphql/utils/guess.js`): được đoán khi mình đã trả lời, người kia chưa trả lời, mình chưa đoán. `partner_guess` chỉ trả về khi **mình đã trả lời** (cùng quy tắc với `partner_answer`). Chấm: chỉ người bị đoán, chỉ khi cả hai đã trả lời và lời đoán tồn tại, chấm lại được (sửa điểm).
- `DailyGuess_submit(guess!): DailyQuestion` (hôm nay); `DailyGuess_score(score!): DailyQuestion` (chấm lời đoán người kia viết về mình hôm nay).
- `Daily_answers_summary` thêm `guess_total`, `guess_right`, `guess_close` (đếm toàn bộ lịch sử); tỉ lệ hiểu nhau = (right + 0.5·close)/total.

**FE** trong `DailyQuestionCard`: sau khi trả lời mà người kia chưa trả lời → ô "Đoán xem {tên} sẽ nói gì?" (tuỳ chọn). Khi cả hai đã trả lời → dưới hai tờ giấy hiện lời đoán của mỗi người; dưới lời đoán về mình có 3 nút chấm (Đúng / Gần đúng / Sai). Sổ `/hoi-dap` hiện tỉ lệ hiểu nhau trong phần thống kê.

### 5.4 Bản đồ những nơi đã đi
**Field mới trên `story-chapters`**: `place_name: String (≤80, default '')`, `lat: Number (default null)`, `lng: Number (default null)`. Validate thuần (`graphql/utils/place.js#cleanPlace`): lat ∈ [-90,90], lng ∈ [-180,180], cả hai cùng có hoặc cùng không; xoá ghim khi gửi `clear_place: true`. Mutation create/update nhận thêm `place_name, lat, lng, clear_place`; type `StoryChapter` trả thêm 3 field. FE `loveStoryApi` thêm vào `STORY_CHAPTER_FIELDS` và mutation.

**FE**
- Dependency mới: `leaflet` (~40 kB gzip), chỉ import trong chunk lazy.
- `components/places/PlacesMap.jsx`: section "Những nơi mình đã đi", lazy + chỉ mount Leaflet khi IntersectionObserver báo gần vào (rootMargin 400px); giữ chỗ chiều cao cố định (tránh CLS). Tile CARTO dark_all (`https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png`) + attribution OSM/CARTO. Marker là `divIcon` tròn màu rose có icon tim (không chỉ dựa vào màu: kèm tên nơi trong popup). Bấm marker → popup tên nơi + ngày + nút "Mở chương" (gọi `onOpenStory`). `fitBounds` theo các ghim; không có ghim → thông điệp EmptyState hướng dẫn gắn nơi trong form chương. Chương khoá chưa mở thì không hiện ghim. Danh sách nơi dạng text bên dưới cho người dùng bàn phím/screen reader.
- `components/places/PlacePicker.jsx` trong `StoryChapterEditor`: ô tên nơi + bản đồ nhỏ, chạm để đặt ghim, nút "Bỏ ghim". Lazy.
- Đặt section ngay sau `TimelineMap`.

### 5.5 Ghi âm
- `utils/cloudinary.js`: endpoint `image/upload` → `auto/upload` (ảnh vẫn ra URL `/image/upload/...` như cũ; audio ra `/video/upload/...`).
- `fileUrl()` FE: chỉ chèn transform ảnh khi URL chứa `/image/upload/`; thêm `audioUrl(file)` trả URL nguyên.
- **Field mới** `voice: String (UploadFiles id, default '')` trên `story-chapters` và `time-capsules`. Type thêm `FILE_VOICE: File` (resolve qua `resolveUploadFile`). Chương: `has_voice_note` giữ nguyên ý nghĩa cũ nhưng server tự đặt `has_voice_note = Boolean(voice)` khi `voice` được gửi. Thư hẹn giờ: `FILE_VOICE` **chỉ trả khi thư đã mở hoặc là của mình** (cùng quy tắc ẩn `content` hiện có).
- Upload: chặn MIME ngoài `image/*` và `audio/*`, tối đa 15 MB (formidable `maxFileSize`).
- `components/voice/VoiceRecorder.jsx`: nút ghi (đỏ khi đang ghi + đồng hồ mm:ss + vạch mức âm vẽ bằng AnalyserNode), tự dừng ở 3:00, nghe thử, ghi lại, xoá. Không hỗ trợ MediaRecorder hoặc bị từ chối mic → thông báo inline rõ cách bật. Trả `Blob` cho form cha; form upload lúc bấm Lưu (giống ảnh).
- `components/voice/VoicePlayer.jsx`: nút play/pause + thanh tiến trình + thời lượng, thay `VoiceNoteButton` giả trong `StoryViewer` khi chương có `FILE_VOICE` (chương cũ chỉ có cờ mà không có file thì giữ hành vi cũ).
- Gắn recorder vào `StoryChapterEditor` (thay công tắc `hasVoiceNote`) và `CapsuleWriter`; player vào `StoryViewer` và `CapsuleLetter`.

### 5.6 Xuất lưu trữ
- `Archive_data: ArchiveData` (đăng nhập): `{generated_at, couple, settings (tagline, final letter…), chapters (kèm FILE_IMAGE, FILE_VOICE, place), gallery, chat, notes (không xoá), answers (toàn bộ ngày), bucket, capsules (chỉ thư đã mở + thư của mình), checkin {full_days, best_streak}, debt (null nếu tài khoản chưa mở cổng sổ nợ: tái dùng kiểm tra `unlocked_ids` có sẵn)}`. Logic chọn lọc thuần trong `graphql/utils/archive.js`.
- FE `utils/archive/buildArchive.js`: tải dữ liệu, tải từng ảnh (Cloudinary `w_1200,q_auto,f_jpg`) và âm thanh → base64 data URL, song song tối đa 4, báo tiến độ; ảnh lỗi thì bỏ ảnh đó, không hỏng cả file. Dựng một chuỗi HTML với CSS inline (nền tối, font hệ thống + Georgia, không phụ thuộc mạng), mục lục neo, các phần: Bìa, Chương (ảnh + giọng nói + nơi), Ảnh, Chat, Sổ câu trả lời, Note, Bucket list, Thư hẹn giờ, Sổ nợ (nếu có), Lời cuối. Escape mọi nội dung người dùng. Tải về `love-story-YYYY-MM-DD.html` qua Blob + `<a download>`.
- Nút "Tải bản lưu trữ" trong `SettingsPanel` → modal tiến độ (thanh %, "Đang tải ảnh 12/48…", nút huỷ). Module dựng HTML lazy-load.

## 6. Thứ tự làm và kiểm chứng
0 → 1 → 2 → 3 → 5 → 4 → 6. Mỗi phần: test thuần trước (TDD) cho logic server, rồi resolver, rồi FE; chạy `npm test`, `eslint .`, `vite build`. Cuối cùng chạy local backend + FE, đăng nhập, mở `/home`, `/nam-cua-minh`, `/hoi-dap`, `/no` và chụp màn hình mobile + desktop để kiểm tra.

## 7. Để lại cho người làm
- Chữ hiển thị cụ thể trên slide và thông báo ping (giọng ấm, tiếng Việt).
- Chọn icon lucide cụ thể cho từng loại ping.
- Kích thước/khoảng cách chi tiết theo token có sẵn.
