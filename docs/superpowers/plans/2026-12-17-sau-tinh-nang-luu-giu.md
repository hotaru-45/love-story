# Sáu tính năng lưu giữ + vá bảo mật: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm ping, đoán câu trả lời, ghi âm, bản đồ nơi đã đi, "Một năm của mình", xuất lưu trữ và vá 2 lỗ bảo mật, không làm hỏng tính năng cũ.

**Architecture:** Mỗi tính năng là module riêng: logic thuần ở `backend/graphql/utils/*.js` (test `node:test`), schema `.gql` + resolver `.js` tự nạp, collection mới đăng ký ở `models/index.js` + `seed/ensureIndexes.js`. FE: component lazy, client trong `love-story/src/utils/loveStoryApi.js`. Field mới trên collection cũ luôn có default.

**Tech Stack:** Node 24, graphql 16, mongoose 9, luxon; React 19, Vite 8, Tailwind 4, framer-motion, lucide-react, thêm `leaflet` (chỉ dependency mới).

**Spec:** `docs/superpowers/specs/2026-12-17-sau-tinh-nang-luu-giu-design.md`

**Thứ tự khác spec §6 một chỗ:** "Một năm của mình" làm sau ping/đoán/ghi âm/bản đồ vì nó đếm dữ liệu của các phần đó.

## Global Constraints

- Resolver bọc `const guard = [auth.check_tenant(), auth.authentication()]` qua `composeResolvers`; mọi mutation ghi gọi `getMemberOrThrow(context)` (`graphql/utils/requirePartner.js`).
- Ngày: `todayKey()`, `fromKey()`, `toKey()` từ `graphql/utils/coupleDate.js` (Asia/Ho_Chi_Minh, `yyyy-MM-dd`).
- Collection mới → `models/index.js` + `MODEL_NAMES` trong `seed/ensureIndexes.js`.
- Field mới trên collection cũ có `default`; bản ghi cũ đọc ra như trước.
- UI tiếng Việt; chỉ token Midnight Rose (`night plum-* blush mist dusk gold paper ink rose-*`), class `surface paper btn-primary btn-ghost field`; icon lucide; nút chạm ≥ 44×44 có `aria-label` khi chỉ có icon; tôn trọng `useReducedMotion`/`lite-mode`.
- Mỗi task kết thúc: `cd backend && npm test` PASS; `cd love-story && npx eslint .` 0 problems; `npx vite build` OK (task chỉ chạm một phía thì chạy phía đó).
- **Không commit theo task** (người dùng yêu cầu): làm xong toàn bộ rồi commit một lần trên nhánh `feat/luu-giu`, message tiếng Việt, kết bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Các bước "Commit" trong task dưới đây = điểm dừng kiểm tra, không chạy git.

## Review Focus

1. Lời đoán của người kia lộ qua Network trước khi mình trả lời → test `shapeGuessForViewer` ở Task 4.
2. Thư hẹn giờ chưa mở lộ file ghi âm qua `FILE_VOICE` → test `shapeCapsuleForViewer` ở Task 6.
3. Bấm ping liên tục / hai tab cùng bấm → giới hạn 30 giây & 20/ngày, test `checkPingLimit` ở Task 2.
4. Upload file lạ (pdf, exe) hoặc > 15 MB qua `/upload` → bị từ chối, test `isAllowedUpload` ở Task 6.
5. Sổ nợ lọt vào bản lưu trữ của tài khoản chưa mở cổng; thư chưa mở lọt vào bản lưu trữ → test `filterArchive` ở Task 12.

---

### Task 1: Vá bảo mật

**Files:**
- Modify: `backend/server.js` (`seedCoupleAccount`, hằng `COUPLE_PASSWORD`)
- Modify: `backend/graphql/schema/LoveStorySettings.gql` (type `LoveStoryPublicSettings`)
- Modify: `love-story/src/utils/loveStoryApi.js` (`PUBLIC_SETTINGS_QUERY`), mọi chỗ FE đọc `anniversary_password` từ public settings
- Modify: `render.yaml`, `backend/ex.env` (thêm `VIEWER_PASSWORD`)
- Test: `backend/test/publicSettings.test.js`

- [ ] **Step 1:** Test `LoveStoryPublicSettings không có anniversary_password`: đọc mọi `graphql/schema/*.gql` bằng `fs`, `mergeTypeDefs` (`@graphql-tools/merge`) → `buildASTSchema`, assert `schema.getType('LoveStoryPublicSettings').getFields()` không có `anniversary_password` và vẫn có `start_date`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Bỏ field khỏi type public; bỏ khỏi `PUBLIC_SETTINGS_QUERY`; grep `anniversaryPassword` ở FE, chỗ nào dùng giá trị từ public settings thì bỏ (settings đầy đủ sau đăng nhập giữ nguyên).
- [ ] **Step 4:** `seedCoupleAccount`: xoá `COUPLE_PASSWORD = '123456'`; nếu chưa có user `love` và không có `process.env.VIEWER_PASSWORD` → `logger.error('Thiếu VIEWER_PASSWORD, bỏ qua tạo tài khoản xem "love"')` rồi return; có thì hash `VIEWER_PASSWORD`. Thêm `VIEWER_PASSWORD` (`sync: false`) vào `render.yaml`, dòng `VIEWER_PASSWORD=` vào `ex.env`.
- [ ] **Step 5:** `npm test` PASS; `node -e "require('./server.js')"` không cần chạy, chỉ `node --check server.js`; FE lint + build.
- [ ] **Step 6:** Commit `Vá bảo mật: bỏ mật khẩu cứng tài khoản xem, API public không trả anniversary_password`.

### Task 2: Ping — backend

**Files:**
- Create: `backend/graphql/utils/ping.js`, `backend/models/schemas/T2014_Pings.js`, `backend/graphql/schema/Pings.gql`, `backend/graphql/schema/Pings.js`
- Modify: `backend/models/index.js` (`Pings` → collection `pings`), `backend/seed/ensureIndexes.js`
- Test: `backend/test/ping.test.js`

**Interfaces:**
- Produces: `PING_KINDS = ['hug','kiss','miss','goodnight']`; `checkPingLimit(lastAt: Date|null, countToday: number, now: Date) -> string|null` (thông báo lỗi hoặc null); `pingCopy(kind, fromName) -> {title, body}`; `summarizePings(rows: {kind}[]) -> [{kind, count}]` (đủ 4 kind theo thứ tự `PING_KINDS`, count 0 nếu không có). Hằng `PING_COOLDOWN_MS = 30000`, `PING_DAILY_MAX = 20`.
- GraphQL: `type PingCount {kind: String count: Int}`; `type PingStatus {sent_today: [PingCount] received_today: [PingCount] unseen: Int last_received_at: String}`; `Query.Ping_status`; `Mutation.Ping_send(kind: String!): PingStatus`, `Mutation.Ping_mark_seen: PingStatus`.
- Model `Pings`: `{from_partner, to_partner (enum male|female), kind (enum PING_KINDS), date, seen: Boolean default false}` + timestamps; index `{to_partner:1,date:1}`, `{from_partner:1,created_at:-1}`.

- [ ] **Step 1:** Tests: `checkPingLimit(null,0,now) === null`; lastAt cách 10 s → chuỗi chứa "Từ từ"; lastAt cách 31 s, count 19 → null; count 20 → chuỗi chứa "20"; `summarizePings([{kind:'hug'},{kind:'hug'},{kind:'kiss'}])` deep equal `[{kind:'hug',count:2},{kind:'kiss',count:1},{kind:'miss',count:0},{kind:'goodnight',count:0}]`; `pingCopy('hug','Duy').body` chứa "Duy"; kind lạ → `pingCopy` throw `/không hợp lệ/`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Viết `ping.js`, model, đăng ký model + index, schema + resolver. `Ping_send`: validate kind, đọc lượt gần nhất của mình + đếm hôm nay, `checkPingLimit`, tạo bản ghi, gọi `notifyPartner(tenant, otherPartner(me.partner), { push: { ...pingCopy(kind, tênMình), tag: 'ping', url: siteUrl('#ping') } })` không `await` (`.catch(()=>{})`), trả status. Tên lấy từ `getOrCreateSettings` (`couple_person1` nam / `couple_person2` nữ). Tài khoản xem gọi `Ping_status` → mọi count 0.
- [ ] **Step 4:** `npm test` PASS.
- [ ] **Step 5:** Commit `Ping: API gửi ôm/hôn/nhớ/ngủ ngon có giới hạn, push cho người kia`.

### Task 3: Ping — FE

**Files:**
- Create: `love-story/src/components/ping/PingBar.jsx`, `love-story/src/data/pingMeta.js`
- Modify: `love-story/src/utils/loveStoryApi.js` (`fetchPingStatus()`, `sendPing(kind)`, `markPingsSeen()`), `love-story/src/components/today/TodayStrip.jsx`

**Interfaces:**
- Consumes: GraphQL ở Task 2.
- Produces: `PING_META: {key, label, verb, Icon}[]` (hug "Ôm" `HandHeart`, kiss "Hôn" `Heart`, miss "Nhớ" `Sparkles`, goodnight "Ngủ ngon" `Moon`); `<PingBar />` không props, đọc `useDaily().status.me.partner` và `useLoveStoryData().coupleInfo`.

- [ ] **Step 1:** API client 3 hàm theo mẫu `fetchBucketItems`.
- [ ] **Step 2:** `PingBar`: `useResource(fetchPingStatus)`; section `id="ping"` class `surface rounded-[2rem]`, tiêu đề "Gửi một cái chạm"; 4 nút tròn 56px + nhãn; bấm → `sendPing`, cập nhật `setData`, scale nhẹ + `navigator.vibrate?.(10)`; lỗi hiện `InlineError`; dòng `role="status" aria-atomic="true"` "Hôm nay {tên người kia} gửi bạn 2 cái ôm, 1 nụ hôn" (bỏ mục 0; không có gì → "Hôm nay chưa có cái chạm nào"). Tài khoản xem: nút `disabled`, dòng "Tài khoản xem không gửi được". `unseen > 0` lúc tải → hiệu ứng tim rơi 1.2 s (bỏ khi reduced motion) rồi `markPingsSeen`.
- [ ] **Step 3:** `TodayStrip`: thêm `<PingBar />` full width (`md:col-span-2`) cuối grid.
- [ ] **Step 4:** lint + build OK.
- [ ] **Step 5:** Commit `Ping: thanh gửi cái chạm trên trang chính`.

### Task 4: Đoán câu trả lời — backend

**Files:**
- Create: `backend/graphql/utils/guess.js`
- Modify: `backend/models/schemas/T2007_DailyAnswers.js` (thêm `guess: {String, default '', maxlength 500}`, `guess_score: {String, enum ['', 'right','close','wrong'], default ''}`), `backend/graphql/schema/DailyQuestions.gql`, `backend/graphql/schema/DailyQuestions.js` (`todayView` select thêm `guess guess_score`)
- Test: `backend/test/guess.test.js`

**Interfaces:**
- Produces: `shapeGuessForViewer(rows: {partner, answer, guess, guess_score}[], me: {partner}) -> {my_guess, my_guess_score, partner_guess, partner_guess_score, can_guess}`; `canGuess(rows, me) -> string|null` (lý do không được đoán); `canScore(rows, me) -> string|null`; `GUESS_SCORES = ['right','close','wrong']`; `guessRate({total, right, close}) -> number|null` (= (right + 0.5·close)/total, làm tròn 2 chữ số; total 0 → null).
- GraphQL: `DailyQuestion` thêm `my_guess my_guess_score partner_guess partner_guess_score: String`, `can_guess: Boolean`; `DailyAnswersSummary` thêm `guess_total guess_right guess_close: Int`; `Mutation.DailyGuess_submit(guess: String!): DailyQuestion`, `Mutation.DailyGuess_score(score: String!): DailyQuestion`.

- [ ] **Step 1:** Tests:
  - mình chưa trả lời, người kia đã đoán về mình → `partner_guess === null`.
  - mình đã trả lời, người kia đã trả lời + đã đoán → `partner_guess` = lời đoán.
  - `can_guess` true chỉ khi mình đã trả lời, người kia chưa trả lời, mình chưa đoán; `canGuess` khi người kia đã trả lời → chuỗi lỗi.
  - `canScore`: chưa đủ hai câu trả lời → lỗi; người kia không đoán → lỗi; đủ → null.
  - `guessRate({total:4,right:2,close:1}) === 0.63`; `guessRate({total:0,right:0,close:0}) === null`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Viết `guess.js`; `todayView` trộn `shapeQuestionForViewer` + `shapeGuessForViewer`. `DailyGuess_submit`: `getMemberOrThrow`, `cleanAnswer` cho guess (tái dùng giới hạn 500), `canGuess`, `updateOne({date: today, partner: me.partner}, {guess})`. `DailyGuess_score`: score ∈ `GUESS_SCORES`, `canScore`, cập nhật `guess_score` trên bản ghi **của người kia**. Summary: đếm bản ghi `guess != ''` và `guess_score` theo loại. Thêm 2 mutation vào `resolversComposition`.
- [ ] **Step 4:** PASS (cả các test dailyQuestion cũ).
- [ ] **Step 5:** Commit `Đoán câu trả lời: API đoán trước, người bị đoán chấm, tỉ lệ hiểu nhau`.

### Task 5: Đoán câu trả lời — FE

**Files:**
- Modify: `love-story/src/utils/loveStoryApi.js` (field mới trong query câu hỏi; `submitGuess(guess)`, `scoreGuess(score)`; summary thêm 3 field), `love-story/src/components/DailyProvider.jsx` (expose `submitGuess`, `scoreGuess` cập nhật `question` state giống `submitAnswer`), `love-story/src/components/daily/DailyQuestionCard.jsx`, `love-story/src/pages/AnswerBook/index.jsx`
- Create: `love-story/src/components/daily/GuessBlock.jsx`

- [ ] **Step 1:** API + provider.
- [ ] **Step 2:** `GuessBlock({question, names, me, other})`: `can_guess` → form textarea "Đoán xem {tên} sẽ nói gì?" + nút "Gửi lời đoán" (tuỳ chọn, có "Bỏ qua" ẩn form trong phiên); đã đoán mà người kia chưa trả lời → thẻ "Bạn đoán: …" khoá; khi `partner_answer` có → hiện "Bạn đoán: … · {điểm}" và "{tên} đoán bạn: …" kèm 3 nút chấm `Đúng`/`Gần đúng`/`Sai` (`aria-pressed`). Render trong `DailyQuestionCard` dưới grid hai tờ giấy.
- [ ] **Step 3:** AnswerBook: ô thống kê "Hiểu nhau {rate}%" khi `guess_total > 0`.
- [ ] **Step 4:** lint + build.
- [ ] **Step 5:** Commit `Đoán câu trả lời: ô đoán và chấm điểm trên thẻ câu hỏi, tỉ lệ hiểu nhau trong sổ`.

### Task 6: Ghi âm — backend

**Files:**
- Create: `backend/router/utils/uploadPolicy.js`
- Modify: `backend/utils/cloudinary.js` (`/image/upload` → `/auto/upload`), `backend/router/controllers/upload.js` (formidable `maxFileSize: 15 * 1024 * 1024`; bỏ file không qua `isAllowedUpload`, trả `{error:'Chỉ nhận ảnh hoặc âm thanh'}`), `backend/models/schemas/T2002_StoryChapters.js` + `T2009_TimeCapsules.js` (`voice: {String, default ''}`), `StoryChapters.gql/.js` (arg `voice`, field `FILE_VOICE: File`; khi `args.voice !== undefined` thì đặt `has_voice_note = Boolean(voice)`), `TimeCapsules.gql/.js` (arg `voice` ở create/update, field `FILE_VOICE: File`), `backend/graphql/utils/capsuleView.js` (trả `voice: locked && !isMine ? null : doc.voice || null`), resolver `TimeCapsule.FILE_VOICE` resolve từ `parent.voice` (null → null)
- Test: `backend/test/uploadPolicy.test.js`, thêm case vào `backend/test/capsuleView.test.js`

**Interfaces:**
- Produces: `isAllowedUpload(mimetype: string) -> boolean` (true với `image/*`, `audio/*`, và `video/webm` vì Chrome ghi âm ra webm có thể báo video); `StoryChapter.FILE_VOICE`, `TimeCapsule.FILE_VOICE` = `{_id, FILE}`.

- [ ] **Step 1:** Tests: `isAllowedUpload('image/png')`, `('audio/webm;codecs=opus')`, `('audio/mp4')`, `('video/webm')` true; `('application/pdf')`, `('')`, `(undefined)` false. capsuleView: thư khoá, không phải của mình, có `voice:'abc'` → `voice === null`; của mình → `'abc'`; đã mở → `'abc'`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Cài đặt như mục Files.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Commit `Ghi âm: upload nhận âm thanh, trường voice cho chương và thư hẹn giờ`.

### Task 7: Ghi âm — FE

**Files:**
- Create: `love-story/src/components/voice/VoiceRecorder.jsx`, `love-story/src/components/voice/VoicePlayer.jsx`, `love-story/src/hooks/useVoiceRecorder.js`
- Modify: `love-story/src/utils/loveStoryApi.js` (`fileUrl` chỉ chèn transform khi URL chứa `/image/upload/`; `export function audioUrl(file)`; `FILE_VOICE { _id FILE }` + `voice` arg trong chương và thư), `LoveStoryDataProvider.jsx` (`mapStory` thêm `voiceUrl`), `StoryChapterEditor.jsx` (thay công tắc `hasVoiceNote` bằng `VoiceRecorder`; lưu: upload blob qua `uploadImage(file, 'voice-notes')` → `voice`; xoá → `voice: ''`), `StoryViewer.jsx` (có `voiceUrl` → `VoicePlayer`, không thì giữ `VoiceNoteButton` cũ khi `hasVoiceNote`), `capsules/CapsuleWriter.jsx`, `capsules/CapsuleLetter.jsx`

**Interfaces:**
- Produces: `useVoiceRecorder({maxMs = 180000}) -> {state: 'idle'|'recording'|'recorded'|'error', elapsedMs, level (0..1), blob, url, error, start(), stop(), reset()}`; `<VoiceRecorder value={blob|null} existingUrl={string|null} onChange={(blob|null) => void} onRemoveExisting={() => void} />`; `<VoicePlayer src={string} label={string} />`.

- [ ] **Step 1:** `useVoiceRecorder`: `MediaRecorder.isTypeSupported` chọn `audio/webm;codecs=opus` rồi `audio/mp4`; `AnalyserNode` cho `level` qua `requestAnimationFrame`; tự `stop()` ở `maxMs`; dọn stream/track/AudioContext khi unmount; không hỗ trợ / từ chối mic → `state:'error'` với câu "Trình duyệt chưa cho dùng micro. Bấm biểu tượng ổ khoá cạnh địa chỉ web để cho phép." Bọc blob thành `File` tên `voice.webm|m4a` trước khi upload.
- [ ] **Step 2:** `VoiceRecorder` UI: nút tròn 56px (Mic / Square khi đang ghi, nền rose-600 khi ghi), đồng hồ `m:ss / 3:00` `tabular-nums`, 24 vạch mức âm (reduced motion: một chấm đỏ tĩnh), sau khi ghi: `VoicePlayer` nghe thử + "Ghi lại" + "Xoá". `aria-live` báo "Đang ghi" / "Đã ghi 0:42".
- [ ] **Step 3:** `VoicePlayer`: `<audio preload="metadata">` ẩn, nút Play/Pause 44px có `aria-label`, thanh tiến trình `input type=range` (tua được), thời lượng; chỉ phát một audio cùng lúc (dừng khi audio khác phát qua sự kiện `play` toàn cục).
- [ ] **Step 4:** Gắn vào editor/viewer/thư như mục Files. Thư khoá của người kia: không có `FILE_VOICE` → không hiện gì.
- [ ] **Step 5:** lint + build.
- [ ] **Step 6:** Commit `Ghi âm: thu giọng trên web, nghe lại trong chương và thư hẹn giờ`.

### Task 8: Bản đồ — backend

**Files:**
- Create: `backend/graphql/utils/place.js`
- Modify: `backend/models/schemas/T2002_StoryChapters.js` (`place_name: {String, default '', maxlength 80}`, `lat: {Number, default null}`, `lng: {Number, default null}`), `StoryChapters.gql/.js` (args `place_name lat lng clear_place`, field `place_name lat lng`)
- Test: `backend/test/place.test.js`

**Interfaces:**
- Produces: `cleanPlace({place_name, lat, lng, clear_place}) -> object` trả phần update: `clear_place` → `{place_name:'', lat:null, lng:null}`; không gửi gì cả → `{}`; có lat/lng hợp lệ → `{place_name (trim, ≤80), lat, lng}`; chỉ đổi `place_name` → `{place_name}`.

- [ ] **Step 1:** Tests: lat 91 → throw `/Vĩ độ/`; lng -181 → throw `/Kinh độ/`; chỉ có lat → throw `/cả hai/`; `place_name` 81 ký tự → throw `/80/`; `{clear_place:true}` → `{place_name:'',lat:null,lng:null}`; `{}` → `{}`; `{lat:10.77,lng:106.7,place_name:' Sài Gòn '}` → `{place_name:'Sài Gòn',lat:10.77,lng:106.7}`.
- [ ] **Step 2:** FAIL → Step 3 cài `place.js` và trộn kết quả vào update/create của chương → Step 4 PASS.
- [ ] **Step 5:** Commit `Bản đồ: lưu nơi chốn cho chương kỷ niệm`.

### Task 9: Bản đồ — FE

**Files:**
- Create: `love-story/src/components/places/PlacesMap.jsx`, `love-story/src/components/places/PlacePicker.jsx`, `love-story/src/components/places/leafletSetup.js`
- Modify: `love-story/package.json` (`npm i leaflet`), `loveStoryApi.js` (field + args), `LoveStoryDataProvider.jsx` (`mapStory` thêm `placeName, lat, lng`), `StoryChapterEditor.jsx` (`PlacePicker` lazy), `love-story/src/pages/Experience.jsx` (lazy `PlacesMap` sau `TimelineMap`, truyền `onOpenStory={openStoryById}`)

**Interfaces:**
- Produces: `leafletSetup.js` export `TILE_URL = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'`, `TILE_ATTRIBUTION` (OSM + CARTO), `heartIcon(L)` (`divIcon` tròn rose có SVG tim, 36px), và import `leaflet/dist/leaflet.css`; `<PlacePicker value={{placeName, lat, lng}} onChange={(v) => void} />`.

- [ ] **Step 1:** `npm i leaflet`.
- [ ] **Step 2:** `PlacesMap`: `SectionHeading` "Những nơi mình đã đi"; khung cao cố định `h-[22rem] md:h-[28rem]` rounded `surface`; `IntersectionObserver` rootMargin 400px → `import('leaflet')` rồi tạo map (scrollWheelZoom off, `fitBounds` padding 40, 1 ghim → setView zoom 12); popup DOM dựng bằng `document.createElement` (không innerHTML nội dung người dùng) gồm tên nơi, ngày, nút "Mở chương" gọi `onOpenStory(id)`; bỏ ghim của chương khoá chưa mở (`useUnlockSystem().isUnlocked`). Dưới bản đồ: danh sách nút text "Tên nơi · ngày" (bấm → `map.flyTo` + mở popup; reduced motion → `setView`). Không có ghim → `EmptyState` "Chưa có nơi nào được ghim. Mở một chương và chọn nơi trên bản đồ nhé." Dọn `map.remove()` khi unmount.
- [ ] **Step 3:** `PlacePicker`: ô "Tên nơi" (`field`) + bản đồ nhỏ 14rem; chạm đặt/kéo ghim; nút "Bỏ ghim"; mặc định trung tâm `[10.78, 106.70]` zoom 10 khi chưa có. Editor gửi `place_name, lat, lng` hoặc `clear_place: true`.
- [ ] **Step 4:** lint + build; kiểm tra chunk `leaflet` tách riêng (không nằm trong entry).
- [ ] **Step 5:** Commit `Bản đồ: section những nơi đã đi và chọn nơi trong form chương`.

### Task 10: Một năm của mình — backend

**Files:**
- Create: `backend/graphql/utils/wrapped.js`, `backend/graphql/schema/Wrapped.gql`, `backend/graphql/schema/Wrapped.js`
- Test: `backend/test/wrapped.test.js`

**Interfaces:**
- Consumes: `groupDays` (`graphql/utils/moods.js`), models `CheckIns DailyAnswers SharedNotes GalleryPhotos StoryChapters ChatMessages BucketItems TimeCapsules Pings`, `getOrCreateSettings`, `guessRate` (Task 4).
- Produces: `buildWrapped(raw, today) -> WrappedSummary` với `raw = {settings, checkins: {date,partner,mood}[], answers: {date,partner,answer,question,guess,guess_score}[], notes: {author_partner|partner, created_at}[], photos: {created_at}[], chapters: {date, created_at, lat}[], chat_count, bucket: {done, done_at}[], capsules_count, pings_total}`. GraphQL `type MoodCount {mood: String count: Int}`, `type WrappedAnswer {date question male_answer female_answer: String}`, `type WrappedMonth {month: String count: Int}`, `type WrappedSummary` với đúng các field ở spec §5.1; `Query.Wrapped_summary`.

- [ ] **Step 1:** Đọc `SharedNotes` schema để biết tên field người viết; ghi đúng tên vào `buildWrapped`.
- [ ] **Step 2:** Tests với dữ liệu nhỏ dựng tay:
  - `days_together` từ `start_date '2025-12-24'` tới `today '2026-12-24'` = 365; `start_date` rỗng → 0.
  - 3 ngày đủ `2026-01-01`, `2026-01-02`, `2026-01-05` + 1 ngày chỉ nam → `checkin_full_days === 3`, `checkin_best_streak === 2`.
  - `moods_male` giảm dần, bỏ `''`.
  - `favorite_answer` = ngày cả hai trả lời có tổng độ dài lớn nhất; không có ngày chung → null.
  - `top_month` đếm chương (theo `created_at`), note, ảnh, bucket xong (`done_at`); hoà thì tháng sớm hơn.
  - `places_count` = số chương có `lat != null`; `guess_rate` null khi không có lượt chấm.
- [ ] **Step 3:** FAIL → cài `buildWrapped` (thuần) + resolver gom dữ liệu bằng `find().select().lean()` lọc `is_delete: {$ne: true}` → PASS.
- [ ] **Step 4:** Commit `Một năm của mình: API tổng kết`.

### Task 11: Một năm của mình — FE

**Files:**
- Create: `love-story/src/pages/Wrapped/index.jsx`, `love-story/src/pages/Wrapped/slides.jsx`, `love-story/src/pages/Wrapped/useStoryPlayer.js`, `love-story/src/components/today/WrappedEntry.jsx`
- Modify: `loveStoryApi.js` (`fetchWrapped()`), `love-story/src/App.jsx` (route `/nam-cua-minh` lazy, bọc auth như `AnswerBookRoute`), `TodayStrip.jsx` (thêm `WrappedEntry`)

**Interfaces:**
- Produces: `buildSlides(summary) -> {key, render}[]` (bỏ slide thiếu dữ liệu); `useStoryPlayer(count, {durationMs = 6000, paused}) -> {index, progress (0..1), next(), prev(), setPaused(bool)}`.

- [ ] **Step 1:** `useStoryPlayer`: rAF tiến `progress`; hết → `next()`; slide cuối dừng; reduced motion → không tự chạy (`progress` = 1 ngay khi vào slide).
- [ ] **Step 2:** Trang: nền `bg-night` + gradient rose/gold tĩnh; thanh phân đoạn trên cùng (`role="progressbar"` có `aria-valuenow` = slide hiện tại); vùng chạm trái 1/3 lùi, phải 2/3 tới; giữ (pointerdown > 200ms) tạm dừng; phím ←/→/Space; nút đóng X 44px `aria-label="Đóng"` về `/home`; `touch-action: manipulation`; slide chuyển bằng `AnimatePresence` fade+y 16px 0.5s; số đếm lên trong 1.2 s (`useMotionValue`/`animate`), reduced motion hiện ngay; `toLocaleString('vi-VN')`.
- [ ] **Step 3:** 9 slide theo spec §5.1 (copy ấm, tiếng Việt). Slide câu trả lời dùng class `paper`. Slide cuối: "Cảm ơn vì một năm" + nút "Xem lại" và "Về trang chính".
- [ ] **Step 4:** `WrappedEntry`: thẻ `surface` full width, icon `Sparkles`, "Một năm của mình", phụ đề "{days_together} ngày, kể lại trong một phút", `Link` tới `/nam-cua-minh`. Đặt đầu `TodayStrip`.
- [ ] **Step 5:** lint + build.
- [ ] **Step 6:** Commit `Một năm của mình: trang story tổng kết`.

### Task 12: Xuất lưu trữ — backend

**Files:**
- Create: `backend/graphql/utils/archive.js`, `backend/graphql/schema/Archive.gql`, `backend/graphql/schema/Archive.js`
- Test: `backend/test/archive.test.js`

**Interfaces:**
- Consumes: `shapeCapsuleForViewer` (đã có `voice` từ Task 6), DebtBook (`unlocked_ids`), mọi model nội dung.
- Produces: `filterArchive(raw, me, today) -> ArchiveData`: thư → qua `shapeCapsuleForViewer`, chỉ giữ `!locked || is_mine`; `debt` = `raw.debt` chỉ khi `raw.debt_unlocked_ids.includes(me._id)`, ngược lại null; note/chương/ảnh/bucket bỏ `is_delete`. GraphQL `Query.Archive_data: String` trả **JSON string** của `ArchiveData` (tránh khai báo hàng chục type chỉ để xuất file); file đính kèm resolve sẵn thành URL (`FILE`).
- [ ] **Step 1:** Tests: thư khoá của người kia bị loại, thư khoá của mình giữ; tài khoản chưa mở cổng → `debt === null`; đã mở → có `debt.items`; bản ghi `is_delete` bị loại.
- [ ] **Step 2:** FAIL → cài `filterArchive` + resolver (resolve `image`, `voice`, `src`, `done_photo` id → URL bằng một truy vấn `UploadFiles.find({_id: {$in: ids}})`) → PASS.
- [ ] **Step 3:** Commit `Lưu trữ: API dữ liệu xuất file`.

### Task 13: Xuất lưu trữ — FE

**Files:**
- Create: `love-story/src/utils/archive/buildArchive.js`, `love-story/src/utils/archive/archiveHtml.js`, `love-story/src/components/ArchiveExport.jsx`
- Modify: `loveStoryApi.js` (`fetchArchiveData()` → `JSON.parse`), `love-story/src/components/SettingsPanel.jsx` (mục "Bản lưu trữ" + nút mở `ArchiveExport`)

**Interfaces:**
- Produces: `buildArchive({onProgress(done,total,label), signal}) -> Promise<Blob>`; `renderArchiveHtml(data, assets: Map<url, dataUrl>) -> string`; `escapeHtml(s)`.

- [ ] **Step 1:** `buildArchive`: lấy dữ liệu; gom URL ảnh (Cloudinary chèn `w_1200,q_auto,f_jpg`) + âm thanh; tải song song tối đa 4 bằng `fetch` → `FileReader.readAsDataURL`; lỗi từng file → bỏ qua; `signal` huỷ được; trả `new Blob([html], {type:'text/html'})`.
- [ ] **Step 2:** `renderArchiveHtml`: tài liệu HTML đầy đủ, `<meta charset="utf-8">`, viewport, CSS inline (nền `#0d0a10`, chữ `#f6e9ee`, phụ `#cdbcc7`, vàng `#e6c48a`, giấy `#fbf6ee`/`#3a2a30`, font Georgia/system), mục lục neo, các phần theo spec §5.6, ảnh `loading="lazy"`, `<audio controls>`; mọi chuỗi người dùng qua `escapeHtml`; phần trống thì bỏ.
- [ ] **Step 3:** `ArchiveExport`: modal antd; nút "Tạo bản lưu trữ"; thanh % + "Đang tải ảnh 12/48…" (`role="status"`); "Huỷ" → abort; xong tự tải `love-story-{todayKey}.html` qua `URL.createObjectURL` + `<a download>` và ghi "Xong. Mở file bằng trình duyệt bất kỳ, không cần mạng."; lỗi hiện inline, giữ đến khi đóng. `buildArchive` import động.
- [ ] **Step 4:** lint + build.
- [ ] **Step 5:** Commit `Lưu trữ: tải bản HTML tự chứa từ Cài đặt`.

### Task 14: Kiểm chứng tổng thể

- [ ] **Step 1:** `cd backend && npm test` (tất cả PASS, gồm 64 test cũ); `cd love-story && npx eslint . && npx vite build`.
- [ ] **Step 2:** Chạy backend local (`npm run dev`, cần `.env` có Mongo) + `npm run dev` FE nếu môi trường có; đăng nhập, mở `/home`, `/nam-cua-minh`, `/hoi-dap`; chụp màn hình 390×844 và 1280×800; console không lỗi. Không có Mongo local thì ghi rõ bước này bị bỏ qua.
- [ ] **Step 3:** Cập nhật `README.md` gốc: env `VIEWER_PASSWORD`, danh sách tính năng mới (một đoạn ngắn).
- [ ] **Step 4:** Commit một lần toàn bộ thay đổi: `Thêm ping, đoán câu trả lời, ghi âm, bản đồ, Một năm của mình, xuất lưu trữ; vá bảo mật`.
