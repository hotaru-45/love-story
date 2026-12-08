# 7 tính năng mới: kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm cảm xúc hôm nay, câu hỏi mỗi ngày, đếm ngược sự kiện, thư hẹn giờ, danh sách điều muốn làm, "ngày này tháng trước", và PWA kèm thông báo đẩy cho Love Story.

**Architecture:** Làm phần nền chung trước:
- `services/notify.js`: gửi mail và push theo partner;
- `services/dailyJobs.js`: các việc hằng ngày, chạy lại nhiều lần không gửi trùng;
- `seed/ensureIndexes.js`;
- test runner `node:test`.

Sau đó mỗi tính năng là một phase riêng, gồm model, schema GraphQL với logic thuần tách ra để test, client trong `loveStoryApi.js`, và section React được lazy-load.

**Tech Stack:**
- Backend: Node 24, graphql-tools, mongoose 9, luxon, nodemailer, `node:test`. Phase 7 thêm `web-push`.
- Frontend: React 19, Tailwind 4 (tokens "Midnight Rose"), antd 6, framer-motion, lucide-react, dayjs. Phase 7 thêm `vite-plugin-pwa` và `@vite-pwa/assets-generator`.

**Spec:** [docs/superpowers/specs/2026-12-08-bay-tinh-nang-moi-design.md](../specs/2026-12-08-bay-tinh-nang-moi-design.md). Đọc spec trước. Các bản phác giao diện, bảng cảm xúc và quy tắc xem dữ liệu đều nằm ở mục 6 của spec.

## Global Constraints

- Ngày luôn được tính ở server qua `graphql/utils/coupleDate.js` (`todayKey()`, `fromKey()`, `toKey()`), dùng múi giờ `Asia/Ho_Chi_Minh` và định dạng `yyyy-MM-dd`. FE không bao giờ tự tính "hôm nay" để ghi dữ liệu.
- Mọi resolver mới đều dùng guard `[auth.check_tenant(), auth.authentication()]`. Mọi mutation ghi dữ liệu phải lấy `getCurrentMember(context)`, và báo lỗi `'Tài khoản này chỉ để xem'` khi `!me.partner`.
- Mọi collection mới phải được đăng ký trong `models/index.js` và có `createIndexes()` trong `seed/ensureIndexes.js`, vì `autoIndex` tắt ở production.
- Xoá luôn là xoá mềm (`is_delete: true`). Mọi truy vấn đọc đều lọc `is_delete: { $ne: true }`.
- Giới hạn độ dài: tiêu đề sự kiện và thư ≤80, nội dung thư ≤5000, câu trả lời ≤500, việc trong danh sách ≤120, ghi chú khi làm xong ≤500.
- Thông báo chỉ đi qua `notifyPartner(...)` và không bao giờ chặn request: lỗi gửi chỉ ghi log. Mọi việc hằng ngày phải "nhận phần" bằng một cập nhật atomic trước khi gửi.
- Giao diện:
  - chỉ dùng token trong `styles/index.css` và các màu cảm xúc ở bảng 6.1 của spec;
  - icon lucide, không dùng emoji làm icon;
  - nút bấm ≥44px;
  - không dùng màu làm tín hiệu duy nhất;
  - lỗi hiện ngay trong khung, không dùng toast tự tắt;
  - mọi section mới được `lazy()` từ `Experience.jsx` và bọc trong `Suspense fallback={<SectionSkeleton/>}`;
  - tôn trọng `usePreferences().lite` và `reducedMotion`.
- Lệnh kiểm tra bắt buộc ở cuối mỗi task:
  - task backend: `cd backend && npm test`;
  - task frontend: `cd love-story && npx eslint . && npx vite build`, và lint không được thêm lỗi mới so với 3 lỗi đã có sẵn.

## Review Focus

1. **Lộ nội dung chưa tới lúc xem:** câu trả lời của người kia khi mình chưa trả lời, hoặc thư hẹn giờ còn khoá khi người xem không phải người viết. Response từ server phải trả `null`, chứ không phải FE tự ẩn đi. Test ở Task 3.1 (`shapeQuestionForViewer`) và Task 1.1 (`shapeCapsuleForViewer`).
2. **Ranh giới ngày lúc 00:00 giờ VN:** thư có `open_at = hôm nay` phải mở đúng 00:00 giờ VN, không phải 00:00 UTC. Tương tự cho `days_left` của sự kiện. Test ở Task 1.1 và Task 4.1 với `today` truyền vào.
3. **Mốc tháng rơi vào ngày không tồn tại**, vd. bắt đầu ngày 31 thì tháng 2 không có ngày 31: mốc phải lùi về ngày cuối tháng, không được nhảy sang tháng sau. Test ở Task 4.1 (`autoMilestones`). Tương tự cho `matchesOnThisDay` ở Task 5.1.
4. **Gửi trùng thông báo** khi GitHub Actions và CronJob trong server cùng chạy `runDailyJobs`. Mỗi việc phải nhận phần bằng một cập nhật atomic. Kiểm tra thủ công ở Task 0.3 bước 5 (gọi `?force=1` hai lần liên tiếp thì lần sau phải trả `already`).
5. **Tài khoản chỉ xem (`partner = ''`) gọi mutation:** phải bị từ chối, không được tạo bản ghi `partner: ''`. Test ở Task 0.1 (`requirePartner`).

---

## Phase 0: Phần nền chung

### Task 0.1: Test runner và guard dùng chung

**Files:**
- Modify: `backend/package.json` (thêm `"test": "node --test"`)
- Create: `backend/graphql/utils/requirePartner.js`
- Test: `backend/test/requirePartner.test.js`

**Interfaces:**
- Produces:
  - `requirePartner(me: {partner} | null) -> me`. Ném `'You are not authenticated!'` khi `me == null`, và ném `'Tài khoản này chỉ để xem, hãy đăng nhập bằng tài khoản riêng'` khi `!me.partner`.
  - `getMemberOrThrow(context) -> Promise<me>`, tức là `requirePartner(await getCurrentMember(context))`.
  - `otherPartner(p: 'male'|'female') -> 'female'|'male'`: trả về partner còn lại.

- [ ] **Step 1:** Viết test:
  - `requirePartner(null)` ném lỗi có message `You are not authenticated!`;
  - `requirePartner({partner:''})` ném lỗi có message chứa `chỉ để xem`;
  - `requirePartner({partner:'female'})` trả về chính object đó.
  - `otherPartner('male') === 'female'`.
- [ ] **Step 2:** `cd backend && npm test` → FAIL (`Cannot find module`).
- [ ] **Step 3:** Implement `requirePartner.js`. Thay đoạn kiểm tra trùng lặp trong `CheckIns.js` (`CheckIn_today`) bằng `getMemberOrThrow`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `chore(be): thêm node:test và guard requirePartner`.

### Task 0.2: Dịch vụ thông báo và mẫu mail chung

**Files:**
- Create: `backend/services/mailTemplate.js`, `backend/services/notify.js`
- Modify: `backend/services/checkinReminder.js` (`buildMail` dùng `mailLayout`), `backend/services/noteNotify.js` (gọi `notifyPartner`)
- Test: `backend/test/mailTemplate.test.js`, `backend/test/notify.test.js`

**Interfaces:**
- Produces:
  - `mailLayout({ heading: string, bodyHtml: string, ctaText?: string, ctaUrl?: string, signature?: string, footnote?: string }) -> string`: khung HTML giống hai mail hiện có (nền `#0d0a10`, thẻ `#fbf6ee`, nút `#e11d48`).
  - `escapeHtml(s) -> string`: export từ `mailTemplate.js`. Hai service cũ dùng hàm này thay cho bản copy riêng.
  - `emailFor(partner: 'male'|'female') -> string|undefined`: `female` → `process.env.REMINDER_TO`, `male` → `process.env.NOTIFY_TO`.
  - `notifyPartner(tenant: string, partner: 'male'|'female', { mail?: {subject, html, text}, push?: {title, body, url, tag} }) -> Promise<{mail: boolean, push: number}>`: không bao giờ throw, lỗi chỉ ghi log. Ở phase này push luôn trả `0`; Task 7.3 sẽ nối push vào.
  - `siteUrl(hash?: string) -> string`: `(process.env.SITE_URL || 'https://hotaru-45.github.io/love-story/') + (hash ? '#/home' + hash : '')`.

- [ ] **Step 1:** Viết test:
  - `mailLayout({heading:'<b>', bodyHtml:'x', ctaText:'Mở', ctaUrl:'https://a'})` chứa `&lt;b&gt;` và `href="https://a"`;
  - với `REMINDER_TO='f@x'` và `NOTIFY_TO='m@x'` thì `emailFor('female') === 'f@x'` và `emailFor('male') === 'm@x'`;
  - khi không cấu hình SMTP, `notifyPartner('t','male',{mail:{...}})` resolve thành `{mail:false, push:0}` mà không throw.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement. Refactor `buildMail` của reminder và `buildNoteMail` sang `mailLayout`, giữ nguyên subject và nội dung chữ. `notifyNewNote` chuyển sang gọi `notifyPartner(tenant, 'male', …)`, nghĩa là phải truyền thêm `tenant` từ `SharedNote_create`.
- [ ] **Step 4:** `npm test` → PASS. Chạy `node -e "const {buildMail}=require('./services/checkinReminder');console.log(buildMail({herName:'Em',hisName:'Anh',left:3,siteUrl:'u',date:'2026-12-08'}).subject)"` và in ra subject như cũ.
- [ ] **Step 5:** Commit `refactor(be): gom gửi mail về notifyPartner và mailLayout`.

### Task 0.3: Việc chạy hằng ngày và index

**Files:**
- Create: `backend/services/dailyJobs.js`, `backend/seed/ensureIndexes.js`
- Modify:
  - `backend/router/controllers/cronReminder.js`: gọi `runDailyJobs`;
  - `backend/server.js`: cron `0 */15 8-23 * * *` gọi `runDailyJobs`, và gọi `ensureIndexes(tenant)` trong `seedCoupleContent`;
  - `backend/seed/seedCouple.js`: bỏ `createIndexes` riêng, chuyển sang `ensureIndexes`;
  - `.github/workflows/checkin-reminder.yml`: thêm `- cron: '0 1 * * *'` và đổi tên thành "Việc hằng ngày (8h & 18h)".
- Test: `backend/test/dailyJobs.test.js`

**Interfaces:**
- Produces:
  - `registerDailyJob(name: string, fn: ({tenant, today, force, test}) => Promise<object>)`.
  - `runDailyJobs({force?, test?}) -> Promise<{ [name]: result | {error} }>`: tìm tenant `LOVESTORY`, rồi chạy tuần tự mọi job đã đăng ký. Một job lỗi không chặn các job sau.
  - Job đầu tiên là `checkinReminder`, bọc `runCheckinReminder`.
  - `ensureIndexes(tenant) -> Promise<void>`: gọi `createIndexes()` cho mọi model T2xxx (CheckIns, SharedNotes và các model mới khi chúng được thêm). Lỗi chỉ ghi log.
- Endpoint `/cron/checkin-reminder` giữ nguyên đường dẫn và cách xác thực, nhưng giờ trả `{ jobs: {...} }`.

- [ ] **Step 1:** Viết test: đăng ký 2 job giả, job A throw và job B trả `{ok:true}`. `runDailyJobs` với tenant được stub (cho phép tiêm `findTenant` qua tham số thứ hai, chỉ dùng trong test) phải trả `{A:{error:'…'}, B:{ok:true}}`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement `dailyJobs.js` và `ensureIndexes.js`, sửa controller, server và workflow.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Chạy local `npm run dev`, rồi gọi `curl -X POST -H "x-cron-secret: $CRON_SECRET" "localhost:3003/cron/checkin-reminder?force=1"` **hai lần**. Lần hai phải trả `checkinReminder.reason === 'hôm nay đã nhắc'` (hoặc lý do "chưa cấu hình" nếu máy local không có SMTP).
- [ ] **Step 6:** Commit `feat(be): dailyJobs chạy 8h và 18h, ensureIndexes dùng chung`.

### Task 0.4: Khung giao diện chung (FE)

**Files:**
- Create:
  - `love-story/src/hooks/useResource.js`;
  - `love-story/src/components/ui/InlineError.jsx`;
  - `love-story/src/components/ui/EmptyState.jsx`;
  - `love-story/src/components/today/TodayStrip.jsx` (ban đầu render `null` vì chưa có con).
- Modify:
  - `love-story/src/pages/Experience.jsx`: lazy `TodayStrip` đặt ngay sau `HomeIntro`;
  - `love-story/src/components/TopNav.jsx`: desktop hiện 6 mục đầu, phần còn lại vào Dropdown "Thêm" (antd `Dropdown`, trigger là nút 44px có `aria-label="Thêm mục"`).

**Interfaces:**
- Produces:
  - `useResource(fetcher: () => Promise<T>, { refetchOnVisible = true }) -> { data: T|null, error: string|null, loading: boolean, reload(): Promise<void>, setData(fn|value) }`. Lần gọi đầu đi qua `setTimeout(…, 0)` (theo mẫu ở `DailyProvider`, tránh lỗi lint set-state-in-effect).
  - `<InlineError message onRetry />`: `role="alert"`, có nút "Thử lại".
  - `<EmptyState icon title description action />`.

- [ ] **Step 1:** Implement ba thành phần trên cùng TopNav "Thêm".
- [ ] **Step 2:** `npx eslint . && npx vite build` → không thêm lỗi lint, build thành công.
- [ ] **Step 3:** Chạy `npm run dev`, mở `/#/home` ở bề rộng 1280px: nav hiện 6 mục và nút "Thêm", trong đó có "Lá thư". Ở 390px thì menu mobile vẫn liệt kê đủ.
- [ ] **Step 4:** Commit `feat(fe): useResource, InlineError, EmptyState, nav gom mục Thêm`.

---

## Phase 1: Thư hẹn giờ (ưu tiên vì 24/12)

### Task 1.1: Backend thư hẹn giờ

**Files:**
- Create:
  - `backend/models/schemas/T2009_TimeCapsules.js` (index `{is_delete:1, open_at:1}`);
  - `backend/graphql/schema/TimeCapsules.gql`, `TimeCapsules.js`;
  - `backend/graphql/utils/capsuleView.js`.
- Modify: `backend/models/index.js` (thêm `TimeCapsules`), `backend/seed/ensureIndexes.js`, `backend/services/dailyJobs.js` (thêm job `capsuleOpen`).
- Test: `backend/test/capsuleView.test.js`

**Interfaces:**
- GraphQL:
  - `type TimeCapsule { _id title content author_partner author_name open_at days_left: Int locked: Boolean is_mine: Boolean unread: Boolean created_at }`
  - `Query.Time_capsules: [TimeCapsule]`, sắp theo `open_at` tăng dần.
  - `Mutation.TimeCapsule_create(title: String!, content: String!, open_at: String!): TimeCapsule`
  - `TimeCapsule_update(_id: ID!, title, content, open_at): TimeCapsule`
  - `TimeCapsule_delete(_id: ID!): Boolean`
  - `TimeCapsule_mark_read(_id: ID!): TimeCapsule`
- Produces:
  - `shapeCapsuleForViewer(doc, me: {_id, partner}, today: 'YYYY-MM-DD') -> TimeCapsule`. Trả `locked = today < doc.open_at`. Trả `content = null` khi `locked && doc.author_id !== me._id`. `days_left` tính bằng `fromKey`. `unread` là true khi chưa khoá, không phải thư của mình, và `me.partner` không có trong `read_by`.
  - `validateOpenAt(open_at, today) -> string`: ném lỗi `'Ngày mở phải sau hôm nay'` nếu `open_at <= today`, và `'Ngày không hợp lệ'` nếu sai định dạng.
- Quy tắc: update chỉ được khi là người viết **và** thư còn khoá. Delete chỉ người viết. Mark_read chỉ người nhận, khi thư đã mở.
- Job `capsuleOpen`:
  - tìm `{open_at: {$lte: today}, opened_notified: {$ne: true}, is_delete: {$ne: true}}`;
  - với từng thư, chạy `updateOne({_id, opened_notified: {$ne: true}}, {opened_notified: true})`; nếu `modifiedCount === 1` thì gọi `notifyPartner(tenant, otherPartner(author_partner), {mail: …, push: {title: 'Có một lá thư vừa mở', url: siteUrl('#capsules')}})`;
  - trả `{opened: n}`.

- [ ] **Step 1:** Viết test cho `shapeCapsuleForViewer`:
  - người nhận, today `2026-12-23`, open `2026-12-24` → `locked:true, content:null, days_left:1`;
  - cùng thư nhưng người xem là người viết → `content` đầy đủ;
  - today `2026-12-24` → `locked:false`, người nhận thấy content, `unread:true`;
  - có `read_by:['female']` và người xem female → `unread:false`.

  Test cho `validateOpenAt('2026-12-08','2026-12-08')` → ném lỗi.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement model, gql, resolver và job.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Kiểm tra thủ công qua GraphiQL (`GET /graphql`). Đăng nhập LHKD, tạo thư `open_at` = ngày mai. Đăng nhập CNPT rồi query `Time_capsules`: `content` phải là `null` ngay trong response JSON.
- [ ] **Step 6:** Commit `feat(be): thư hẹn giờ và job mở thư`.

### Task 1.2: Giao diện thư hẹn giờ

**Files:**
- Create: `love-story/src/components/capsules/TimeCapsules.jsx`, `CapsuleWriter.jsx`, `CapsuleLetter.jsx`
- Modify:
  - `love-story/src/utils/loveStoryApi.js`: thêm `fetchTimeCapsules`, `createTimeCapsule`, `updateTimeCapsule`, `deleteTimeCapsule`, `markCapsuleRead`;
  - `love-story/src/pages/Experience.jsx`: lazy `TimeCapsules`, đặt trước `FinalLetter`;
  - `love-story/src/components/TopNav.jsx`: thêm `{ id: 'capsules', label: 'Thư hẹn giờ' }` trước `final-letter`;
  - `love-story/src/styles/index.css`: thêm `.envelope` và `.wax-seal` trong `@layer components`.

**Interfaces:**
- Consumes: `useResource`, `EmptyState`, `InlineError` (Task 0.4); GraphQL ở Task 1.1.
- Mốc "Kỷ niệm 1 năm" cho chip nhanh: tính ở FE từ `coupleInfo.startDate` (lấy qua `useLoveStoryData`), là lần tròn năm kế tiếp sau hôm nay. Phase 4 sẽ chuyển sang dùng `Couple_events_upcoming`.

- [ ] **Step 1:** Dựng `TimeCapsules` theo mục 6.4 của spec:
  - section `id="capsules"`, `SectionHeading eyebrow="Gửi tương lai"`;
  - lưới `grid-cols-2 sm:grid-cols-3`;
  - phong bì còn khoá dùng `aria-disabled` và có tooltip; nhãn "Mới" luôn kèm chữ.
- [ ] **Step 2:** Dựng `CapsuleWriter`:
  - Modal antd;
  - `Form` có label hiển thị, báo lỗi ngay dưới trường;
  - chip ngày nhanh là radiogroup;
  - DatePicker `disabledDate` chặn hôm nay trở về trước;
  - nút gửi chỉ bị disable khi đang gửi.
- [ ] **Step 3:** Dựng `CapsuleLetter`:
  - Portal kèm lớp phủ;
  - nền `.paper`;
  - focus trap, Escape để đóng;
  - khi mở thì gọi `markCapsuleRead` nếu `unread`.
- [ ] **Step 4:** `npx eslint . && npx vite build` → pass.
- [ ] **Step 5:** Kiểm tra thủ công (skill `run`, viewport 390 và 1280):
  - Viết thư bằng tài khoản A. Tài khoản B thấy phong bì khoá và không mở được. Tab Network không có `content`.
  - Đặt `open_at` = hôm nay trực tiếp trong DB: B mở được, nhãn "Mới" biến mất sau khi đọc.
- [ ] **Step 6:** Commit `feat(fe): section thư hẹn giờ`.

---

## Phase 2: Cảm xúc hôm nay

### Task 2.1: Backend cảm xúc

**Files:**
- Modify: `backend/models/schemas/T2005_CheckIns.js` (thêm `mood: {type:String, enum:MOODS, default:''}`), `backend/graphql/schema/CheckIns.gql`, `backend/graphql/schema/CheckIns.js`
- Create: `backend/graphql/utils/moods.js`
- Test: `backend/test/moods.test.js`, `backend/test/checkInDays.test.js`

**Interfaces:**
- Produces:
  - `MOODS = ['', 'happy', 'loving', 'calm', 'tired', 'sad', 'missing']`;
  - `cleanMood(v) -> string`: ném `'Cảm xúc không hợp lệ'` nếu giá trị không nằm trong `MOODS`, và trả `''` nếu `v` là `undefined` hoặc `null`;
  - `groupDays(rows: {date, partner, mood}[]) -> CheckInDay[]`: tách từ `buildStatus` ra, có thêm `male_mood` và `female_mood`.
- GraphQL:
  - `CheckInDay { date male female male_mood female_mood }`;
  - `CheckInStatus` thêm `today_male_mood`, `today_female_mood`;
  - `CheckIn_today(mood: String)`;
  - `CheckIn_set_mood(mood: String!): CheckInStatus`.
- Hành vi: `CheckIn_today(mood)` và `CheckIn_set_mood` upsert theo `{date, partner}`, dùng `$setOnInsert: {user_id, is_seed:false}` và `$set: {mood}` (chỉ `$set` khi `mood` được truyền).

- [ ] **Step 1:** Viết test:
  - `cleanMood('angry')` ném lỗi; `cleanMood(undefined) === ''`;
  - `groupDays([{date:'2026-12-01',partner:'male',mood:'happy'},{date:'2026-12-01',partner:'female',mood:''}])` deep-equal `[{date:'2026-12-01',male:true,female:true,male_mood:'happy',female_mood:''}]`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement. `buildStatus` gọi `groupDays`; query `CheckIns.find` select thêm `mood`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(be): cảm xúc khi điểm danh`.

### Task 2.2: Giao diện cảm xúc

**Files:**
- Create: `love-story/src/data/dailyMoodMeta.js`, `love-story/src/components/daily/MoodPicker.jsx`
- Modify:
  - `love-story/src/components/DailyCheckIn.jsx`: `TodayCard`, `PartnerStatus`, `DayCell` label;
  - `love-story/src/components/DailyProvider.jsx`: `checkIn(mood?)` và `setMood(mood)` cập nhật lạc quan, lỗi thì hoàn tác;
  - `love-story/src/utils/loveStoryApi.js`: `CHECK_IN_FIELDS` thêm field, `checkInToday(mood)`, `setCheckInMood(mood)`.

**Interfaces:**
- Produces:
  - `DAILY_MOODS: {key, label, Icon, colorClass}[]` theo đúng bảng 6.1 của spec;
  - `moodLabel(key) -> string`;
  - `<MoodPicker value onChange disabled />`:
    - `role="radiogroup"`, `aria-label="Cảm xúc hôm nay"`;
    - mỗi nút có `role="radio"` và `aria-checked`, kích thước tối thiểu `h-16 w-14`;
    - phím mũi tên trái/phải để di chuyển chọn;
    - nút đang chọn có `ring-2 ring-gold` **và** nhãn đậm (không chỉ đổi màu).

- [ ] **Step 1:** Implement theo bản phác ở 6.1 của spec. Nếu đã điểm danh thì đổi cảm xúc sẽ gọi `setMood`; nếu chưa thì cảm xúc được gửi kèm lúc bấm "Điểm danh".
- [ ] **Step 2:** `npx eslint . && npx vite build` → pass.
- [ ] **Step 3:** Kiểm tra thủ công:
  - Dùng bàn phím: Tab vào nhóm, mũi tên để chọn, Space để xác nhận.
  - Bật trình đọc màn hình (hoặc xem cây accessibility trong Playwright) thì đọc được "Vui, đã chọn".
  - Bên tài khoản kia, trong vòng 30 giây phải thấy "☺ Vui" dưới tên của người này.
- [ ] **Step 4:** Commit `feat(fe): chọn cảm xúc khi điểm danh`.

---

## Phase 3: Câu hỏi mỗi ngày

### Task 3.1: Backend câu hỏi mỗi ngày

**Files:**
- Create:
  - `backend/data/dailyQuestions.js`: ≥150 câu, `module.exports = [{ q: string, topic: 'memory'|'dream'|'know'|'fun'|'deep' }]`;
  - `backend/models/schemas/T2007_DailyAnswers.js`: unique `{date:1, partner:1}`;
  - `backend/graphql/schema/DailyQuestions.gql`, `DailyQuestions.js`;
  - `backend/graphql/utils/dailyQuestion.js`.
- Modify: `backend/models/index.js`, `backend/seed/ensureIndexes.js`
- Test: `backend/test/dailyQuestion.test.js`

**Interfaces:**
- Produces:
  - `questionFor(dateKey: string) -> {index: number, q: string}`, với `index = daysBetween('2025-12-24', dateKey) mod N` (đảm bảo không âm).
  - `shapeQuestionForViewer(date, rows: {partner, answer}[], me: {partner}) -> {date, question, my_answer, partner_answered, partner_answer}`. Trả `partner_answer = null` khi `!my_answer`.
  - `cleanAnswer(text)`: trim; ném lỗi nếu rỗng hoặc dài hơn 500 ký tự.
- GraphQL:
  - `type DailyQuestion { date question my_answer partner_answered: Boolean partner_answer }`;
  - `type DailyAnswerDay { date question male_answer female_answer }`;
  - `Query.Daily_question: DailyQuestion`;
  - `Query.Daily_answers_history(before: String, limit: Int): [DailyAnswerDay]`: chỉ lấy `date < today`, `limit` tối đa 50, mặc định 20;
  - `Mutation.DailyAnswer_submit(answer: String!): DailyQuestion`: upsert câu trả lời của hôm nay, **đồng thời** upsert CheckIns `{date: today, partner}` với `$setOnInsert`, rồi gọi `notifyPartner(tenant, otherPartner(partner), {push: {title: '<tên> đã trả lời câu hỏi hôm nay', url: siteUrl('#check-in')}})`. Từ Phase 7 thì push mới thực sự được gửi.

- [ ] **Step 1:** Viết test:
  - `questionFor('2025-12-24').index === 0`; `questionFor('2025-12-25').index === 1`;
  - hai lần `questionFor` với cùng một ngày cho cùng kết quả;
  - `shapeQuestionForViewer('d', [{partner:'male', answer:'A'}], {partner:'female'})` → `{my_answer:null, partner_answered:true, partner_answer:null}`;
  - khi có thêm `{partner:'female', answer:'B'}` thì `partner_answer === 'A'`;
  - `cleanAnswer('x'.repeat(501))` ném lỗi;
  - `require('../data/dailyQuestions').length >= 150`, và không có câu nào trùng nhau.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement, bao gồm cả việc viết 150 câu hỏi (yêu cầu giọng văn ở mục 9 của spec).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(be): câu hỏi mỗi ngày, trả lời tính luôn điểm danh`.

### Task 3.2: Giao diện câu hỏi mỗi ngày

**Files:**
- Create: `love-story/src/components/daily/DailyQuestionCard.jsx`, `love-story/src/components/daily/AnswerHistory.jsx`
- Modify:
  - `love-story/src/components/DailyProvider.jsx`: poll thêm `fetchDailyQuestion` trong cùng `Promise.allSettled`, thêm `question` và `submitAnswer(text)` vào context; `submitAnswer` cập nhật luôn `status` bằng cách refresh sau khi trả lời xong;
  - `love-story/src/components/DailyCheckIn.jsx`: bố cục `grid lg:grid-cols-2` gồm `TodayCard` và `DailyQuestionCard`;
  - `love-story/src/utils/loveStoryApi.js`: `fetchDailyQuestion`, `submitDailyAnswer`, `fetchAnswerHistory(before)`.

**Interfaces:**
- Consumes: `useDaily()` có thêm `question` và `submitAnswer`.

- [ ] **Step 1:** Implement 4 trạng thái theo mục 6.2 của spec.
  - Thẻ người kia khi chưa được xem: chỉ hiện chữ "Trả lời để xem em nói gì" trên một nền blur trang trí. **Không đưa nội dung thật vào DOM.**
  - Bộ đếm ký tự `n/500`, chuyển `text-rose-300` khi vượt 90%.
  - `AnswerHistory` dùng antd `Drawer` (`placement="right"`, `width` min(480px, 100vw)), tải thêm qua nút "Xem thêm" (không dùng cuộn vô hạn, để bàn phím dùng được).
- [ ] **Step 2:** `npx eslint . && npx vite build` → pass.
- [ ] **Step 3:** Kiểm tra thủ công:
  - A trả lời; B thấy "Trả lời để xem…", và trong tab Network câu trả lời của A là `null`.
  - B trả lời xong thì thấy cả hai câu.
  - Lịch tim của B hôm nay tính là đã điểm danh.
- [ ] **Step 4:** Commit `feat(fe): thẻ câu hỏi mỗi ngày và sổ câu trả lời`.

---

## Phase 4: Đếm ngược sự kiện

### Task 4.1: Backend sự kiện

**Files:**
- Create:
  - `backend/models/schemas/T2008_CoupleEvents.js` (index `{is_delete:1, date:1}`);
  - `backend/graphql/schema/CoupleEvents.gql`, `CoupleEvents.js`;
  - `backend/graphql/utils/eventDates.js`.
- Modify: `backend/models/index.js`, `backend/seed/ensureIndexes.js`, `backend/services/dailyJobs.js` (thêm job `eventReminder`)
- Test: `backend/test/eventDates.test.js`

**Interfaces:**
- Produces:
  - `nextOccurrence({date, repeat_yearly}, today) -> 'YYYY-MM-DD' | null`. Sự kiện một lần đã qua trả `null`. Sự kiện hằng năm rơi vào 29/02 thì năm không nhuận dùng 28/02.
  - `autoMilestones(startDate: 'YYYY-MM-DD', today) -> [{title, date, kind:'anniversary', auto:true}]`: gồm mốc tháng kế tiếp ("Tròn N tháng yêu", nếu ngày bắt đầu > số ngày của tháng thì lấy ngày cuối tháng; khi N chia hết cho 12 thì bỏ mốc tháng và chỉ giữ mốc năm) và mốc năm kế tiếp ("Kỷ niệm N năm").
  - `daysLeft(dateKey, today) -> number`.
  - `reminderKeyFor(event, today) -> string|null`: trả `'<occurrence>'` khi `daysLeft === remind_days_before` và `remind_days_before > 0`; trả `'<occurrence>#0'` khi `daysLeft === 0`; còn lại trả `null`.
- GraphQL:
  - `type CoupleEvent { _id title kind date days_left: Int auto: Boolean repeat_yearly: Boolean remind_days_before: Int }`;
  - `Query.Couple_events_upcoming(limit: Int): [CoupleEvent]`: gộp sự kiện trong DB (dùng `nextOccurrence`) với `autoMilestones(settings.start_date)`, sắp theo `days_left`;
  - `Mutation.CoupleEvent_create(title: String!, date: String!, kind: String, repeat_yearly: Boolean, remind_days_before: Int)`, `CoupleEvent_update(_id: ID!, …)`, `CoupleEvent_delete(_id: ID!)`;
  - `remind_days_before` chỉ nhận `0|1|3|7`; `kind` chỉ nhận `date|trip|birthday|anniversary|other`.
- Job `eventReminder`: với mỗi sự kiện có `key = reminderKeyFor(e, today)`, chạy `updateOne({_id, last_reminded_for: {$ne: key}}, {last_reminded_for: key})`; nếu thành công thì `notifyPartner` cho **cả hai** partner.

- [ ] **Step 1:** Viết test:
  - `autoMilestones('2025-12-24','2026-12-08')` chứa `{title:'Kỷ niệm 1 năm', date:'2026-12-24'}` và không chứa "Tròn 12 tháng";
  - `autoMilestones('2026-01-31','2026-02-10')` có mốc tháng là `2026-02-28`;
  - `nextOccurrence({date:'2024-02-29',repeat_yearly:true},'2026-01-01') === '2026-02-28'`;
  - `nextOccurrence({date:'2026-12-01',repeat_yearly:false},'2026-12-08') === null`;
  - `reminderKeyFor({date:'2026-12-10',remind_days_before:1,repeat_yearly:false},'2026-12-09') === '2026-12-10'`;
  - cùng sự kiện đó với today `2026-12-10` → `'2026-12-10#0'`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(be): sự kiện đếm ngược, mốc tự sinh, nhắc trước`.

### Task 4.2: Giao diện đếm ngược

**Files:**
- Create: `love-story/src/components/today/UpcomingEvents.jsx`, `love-story/src/components/today/EventEditor.jsx`, `love-story/src/data/eventKindMeta.js`
- Modify:
  - `love-story/src/components/today/TodayStrip.jsx`: render `UpcomingEvents`, bố cục `grid md:grid-cols-2 gap-6 max-w-5xl mx-auto px-6`;
  - `love-story/src/utils/loveStoryApi.js`: `fetchUpcomingEvents`, `createCoupleEvent`, `updateCoupleEvent`, `deleteCoupleEvent`;
  - `love-story/src/components/capsules/CapsuleWriter.jsx`: chip "Kỷ niệm 1 năm" lấy từ `fetchUpcomingEvents`, chọn mục `auto && kind==='anniversary'` có `days_left` nhỏ nhất.

**Interfaces:**
- Produces: `EVENT_KINDS: {key, label, Icon}[]` với các icon lucide: date→`Coffee`, trip→`Plane`, birthday→`Cake`, anniversary→`Heart`, other→`CalendarDays`.

- [ ] **Step 1:** Implement theo mục 6.3 của spec.
  - Số ngày còn lại dùng `font-display text-6xl lining-nums`. Phải có cả chữ "ngày" và câu đầy đủ cho trình đọc màn hình (`aria-label="Còn 16 ngày tới Kỷ niệm 1 năm, 24/12"`).
  - Sự kiện tự sinh không có menu sửa.
  - `EventEditor` dùng `Segmented` cho số ngày nhắc trước, `DatePicker` định dạng `DD/MM/YYYY`.
  - Xoá dùng `Popconfirm`.
- [ ] **Step 2:** `npx eslint . && npx vite build` → pass.
- [ ] **Step 3:** Kiểm tra thủ công:
  - Thêm sự kiện ngày mai với nhắc trước 1 ngày, rồi gọi `/cron/checkin-reminder?force=1`: phải nhận mail, và gọi lần hai thì không nhận thêm.
  - Ở 390px không bị cuộn ngang.
- [ ] **Step 4:** Commit `feat(fe): thẻ đếm ngược sự kiện`.

---

## Phase 5: Ngày này tháng trước

### Task 5.1: Backend "ngày này"

**Files:**
- Create: `backend/graphql/schema/OnThisDay.gql`, `OnThisDay.js`, `backend/graphql/utils/onThisDay.js`
- Test: `backend/test/onThisDay.test.js`

**Interfaces:**
- Produces:
  - `parseChapterDate('DD/MM/YYYY') -> 'YYYY-MM-DD' | null`;
  - `matchesOnThisDay(dateKey, today) -> {match: boolean, months_ago: number}`, theo quy tắc ở mục 6.6 của spec;
  - `excerpt(text, 160) -> string`: cắt ở ranh giới từ và thêm `…`.
- GraphQL:
  - `type OnThisDayItem { kind ref_id date months_ago: Int title excerpt FILE_IMAGE: File }`;
  - `Query.On_this_day: [OnThisDayItem]`: tối đa 6 mục; bỏ chương `locked`; note quy `created_at` về `toKey` giờ VN; câu trả lời chỉ lấy ngày mà cả hai đều đã trả lời (khi Phase 3 chưa có thì phần này để rỗng).

- [ ] **Step 1:** Viết test:
  - `parseChapterDate('24/06/2026') === '2026-06-24'`; `parseChapterDate('???') === null`;
  - `matchesOnThisDay('2026-11-08','2026-12-08')` → `{match:true, months_ago:1}`;
  - `matchesOnThisDay('2026-12-08','2026-12-08').match === false`;
  - `matchesOnThisDay('2026-01-31','2026-02-28')` → `{match:true, months_ago:1}`;
  - `matchesOnThisDay('2026-01-30','2026-02-27').match === false`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(be): ngày này tháng trước`.

### Task 5.2: Giao diện "ngày này"

**Files:**
- Create: `love-story/src/components/today/OnThisDay.jsx`
- Modify:
  - `love-story/src/components/today/TodayStrip.jsx`: `OnThisDay` ở cột trái, `UpcomingEvents` ở cột phải; khi `OnThisDay` rỗng thì `UpcomingEvents` chiếm cả hàng (`md:col-span-2`);
  - `love-story/src/pages/Experience.jsx`: truyền `onOpenStory={(id) => setStoryIndex(stories.findIndex(s => s.id === id))}` xuống `TodayStrip`;
  - `love-story/src/utils/loveStoryApi.js`: `fetchOnThisDay`.

- [ ] **Step 1:** Implement theo mục 6.6 của spec.
  - Chuyển mục bằng nút trước/sau 44px có `aria-label`, kèm dòng "2 / 3" có `aria-live="polite"`.
  - Chừa sẵn chiều cao (`min-h-[220px]`) khi đang tải.
  - Rỗng thì trả `null`, không hiện empty state, vì đây là phần thưởng chứ không phải chức năng chính.
- [ ] **Step 2:** `npx eslint . && npx vite build` → pass.
- [ ] **Step 3:** Kiểm tra thủ công: tạm sửa ngày một note trong DB về cùng ngày của tháng trước, thì thẻ phải hiện, và bấm vào chương thì mở `StoryViewer` đúng chương.
- [ ] **Step 4:** Commit `feat(fe): thẻ ngày này tháng trước`.

---

## Phase 6: Danh sách điều muốn làm

### Task 6.1: Backend danh sách điều muốn làm

**Files:**
- Create:
  - `backend/models/schemas/T2010_BucketItems.js` (index `{is_delete:1, done:1, sort_order:1}`);
  - `backend/graphql/schema/BucketList.gql`, `BucketList.js`;
  - `backend/graphql/utils/bucket.js`.
- Modify:
  - `backend/models/index.js`, `backend/seed/ensureIndexes.js`;
  - `backend/graphql/schema/StoryChapters.js`: export `nextSortOrder` để dùng lại.
- Test: `backend/test/bucket.test.js`

**Interfaces:**
- Produces:
  - `chapterFromBucket(item, {done_at, note, photo}) -> {date: 'DD/MM/YYYY', title, content, mood:'happy', image, has_voice_note:false, locked:false}`;
  - `cleanBucketTitle(t)`: trim, độ dài 1–120;
  - `BUCKET_CATEGORIES = ['travel','food','experience','home','other']`.
- GraphQL:
  - `type BucketItem { _id title category done: Boolean done_at done_note chapter_id sort_order FILE_PHOTO: File created_at }`;
  - `type BucketList { items: [BucketItem] total: Int done_count: Int }`;
  - `type BucketCompleteResult { item: BucketItem chapter: StoryChapter }`;
  - `Query.Bucket_items: BucketList`;
  - `Mutation.BucketItem_create(title: String!, category: String)`, `BucketItem_update(_id: ID!, title, category)`, `BucketItem_delete(_id: ID!)`;
  - `BucketItem_complete(_id: ID!, done_at: String, photo: String, note: String, make_chapter: Boolean): BucketCompleteResult`: nếu thiếu `done_at` thì dùng `todayKey()`; chương được tạo bằng `StoryChapters(tenant)` với `sort_order = nextSortOrder`;
  - `BucketItem_uncomplete(_id: ID!): BucketItem`: xoá `done*` nhưng giữ `chapter_id` và chương.

- [ ] **Step 1:** Viết test:
  - `chapterFromBucket({title:'Đi Đà Lạt'}, {done_at:'2026-12-20', note:'', photo:'abc'})` deep-equal `{date:'20/12/2026', title:'Đi Đà Lạt', content:'Đi Đà Lạt', mood:'happy', image:'abc', has_voice_note:false, locked:false}`;
  - `cleanBucketTitle('  ')` ném lỗi.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(be): danh sách điều muốn làm, hoàn thành thì tạo chương`.

### Task 6.2: Giao diện danh sách điều muốn làm

**Files:**
- Create:
  - `love-story/src/components/bucket/BucketList.jsx`, `BucketCompleteModal.jsx`;
  - `love-story/src/data/bucketMeta.js` (gồm `BUCKET_CATEGORIES` với nhãn và icon lucide: `Plane`, `UtensilsCrossed`, `Sparkles`, `House`, `Star`; cùng `BUCKET_SUGGESTIONS`, 12 chuỗi).
- Modify:
  - `love-story/src/components/LoveStoryDataProvider.jsx`: thêm `addStoryLocal(rawChapter)`, dùng `mapStory` rồi chèn vào `stories` theo `sortOrder`;
  - `love-story/src/pages/Experience.jsx`: lazy `BucketList`, đặt sau `MemoryGallery`;
  - `love-story/src/components/TopNav.jsx`: `{ id: 'bucket', label: 'Ước mơ' }` sau `gallery`;
  - `love-story/src/utils/loveStoryApi.js`: các hàm `fetchBucketItems`, `createBucketItem`, `updateBucketItem`, `deleteBucketItem`, `completeBucketItem`, `uncompleteBucketItem`.

**Interfaces:**
- Consumes:
  - `uploadImage(file, 'bucket-items')` có sẵn trong `loveStoryApi.js`;
  - `ImagePickerField` có sẵn;
  - `useLoveStoryData().addStoryLocal`.

- [ ] **Step 1:** Implement theo mục 6.5 của spec.
  - Thanh tiến độ có `role="progressbar"`, `aria-valuenow`, `aria-valuemax`, `aria-label="Đã làm 12 trên 40 điều"`.
  - Checkbox là `button` tròn 44px có `aria-label="Đánh dấu đã làm: <tên>"`.
  - Ô thêm nhanh có `<label class="sr-only">`.
  - Polaroid dùng `aspect-[4/5]` và chừa sẵn chỗ cho ảnh.
  - Thêm hoặc xoá thì cập nhật lạc quan; lỗi thì hoàn tác và hiện `InlineError`.
- [ ] **Step 2:** `npx eslint . && npx vite build` → pass.
- [ ] **Step 3:** Kiểm tra thủ công: hoàn thành một việc kèm ảnh và bật "Thêm thành chương". Chương mới phải hiện ngay trong StoryEngine và TimelineMap mà không cần tải lại trang, và vẫn còn sau khi tải lại.
- [ ] **Step 4:** Commit `feat(fe): section điều muốn làm cùng nhau`.

---

## Phase 7: PWA và thông báo đẩy

### Task 7.1: Cài đặt PWA

**Files:**
- Modify:
  - `love-story/package.json`: devDependencies `vite-plugin-pwa`, `@vite-pwa/assets-generator`; script `"icons": "pwa-assets-generator --preset minimal-2023 public/favicon.svg"`;
  - `love-story/vite.config.js`: thêm `VitePWA({...})` theo mục 6.7 của spec;
  - `love-story/index.html`: `apple-touch-icon`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style=black-translucent`;
  - `love-story/src/main.jsx`: `registerSW({ immediate: true })` từ `virtual:pwa-register`.
- Create: `love-story/src/sw.js` (precacheAndRoute, runtime caching theo spec, chưa có push), `love-story/public/pwa-192x192.png`, `pwa-512x512.png`, `maskable-icon-512x512.png`, `apple-touch-icon-180x180.png` (sinh bằng `npm run icons`).

- [ ] **Step 1:** Cài đặt và cấu hình như trên.
- [ ] **Step 2:** `npx vite build`, rồi kiểm tra `dist/manifest.webmanifest` có `"start_url":"./"` và `"display":"standalone"`, và `dist/sw.js` có tồn tại.
- [ ] **Step 3:** Chạy `npx vite preview`, rồi trong Chrome DevTools mở Application → Manifest: không có cảnh báo về icon; Service Worker ở trạng thái "activated". Chuyển sang Offline rồi tải lại: phần khung và trang Login vẫn hiện (dữ liệu có thể báo lỗi kết nối qua `InlineError`).
- [ ] **Step 4:** Kiểm tra bằng grep: `dist/sw.js` không chứa route nào cho `graphql`.
- [ ] **Step 5:** Commit `feat(fe): PWA cài lên màn hình chính, cache khung app`.

### Task 7.2: Gợi ý cài đặt

**Files:**
- Create: `love-story/src/components/pwa/InstallPrompt.jsx`, `love-story/src/hooks/useInstallPrompt.js`
- Modify: `love-story/src/pages/Experience.jsx` (render `InstallPrompt`), `love-story/src/components/SettingsPanel.jsx` (mục "Cài lên điện thoại")

**Interfaces:**
- Produces: `useInstallPrompt() -> { canInstall: boolean, isIOS: boolean, isStandalone: boolean, promptInstall(): Promise<'accepted'|'dismissed'>, dismiss(): void, dismissed: boolean }`. `dismissed` lưu trong `localStorage['love-story-install-dismissed-at']` và hết hạn sau 14 ngày.

- [ ] **Step 1:** Implement theo mục 6.7 của spec.
  - Banner nằm ở đáy, phía trên cụm nút nổi, có `role="dialog"` không chặn thao tác, `aria-label="Cài ứng dụng"`.
  - Hai nút "Cài đặt" và "Để sau", cả hai ≥44px.
  - Đang ở chế độ standalone thì không hiện banner.
- [ ] **Step 2:** `npx eslint . && npx vite build` → pass.
- [ ] **Step 3:** Commit `feat(fe): gợi ý cài web lên màn hình chính`.

### Task 7.3: Thông báo đẩy

**Files:**
- Modify:
  - `backend/package.json` (thêm `web-push`), `render.yaml` và `backend/ex.env` (thêm `VAPID_*`);
  - `backend/services/notify.js`: nhánh push;
  - `backend/graphql/schema/CheckIns.js` (sau khi điểm danh, push cho người kia), `SharedNotes.js` (push cả hai chiều), `backend/services/checkinReminder.js` (push cho nữ lúc 18:00).
- Create:
  - `backend/models/schemas/T2011_PushSubscriptions.js` (unique `endpoint`), `backend/graphql/schema/Push.gql`, `Push.js`;
  - `love-story/src/components/pwa/NotificationToggle.jsx`, `love-story/src/hooks/usePushSubscription.js`.
- Modify (FE): `love-story/src/sw.js` (xử lý `push` và `notificationclick`), `love-story/src/components/SettingsPanel.jsx`, `love-story/src/utils/loveStoryApi.js` (`fetchPushPublicKey`, `savePushSubscription`, `removePushSubscription`).
- Test: `backend/test/notifyPush.test.js`

**Interfaces:**
- GraphQL:
  - `Query.Push_public_key: String`;
  - `Mutation.PushSubscription_save(endpoint: String!, p256dh: String!, auth: String!): Boolean`: upsert theo `endpoint`, gắn `user_id` và `partner` của người gọi;
  - `PushSubscription_remove(endpoint: String!): Boolean`.
- Produces:
  - `sendPushTo(tenant, partner, payload, { sender = webpush.sendNotification })`: gửi tới mọi subscription; lỗi `statusCode` 404 hoặc 410 thì xoá subscription đó; trả số lần gửi thành công. Tham số `sender` dùng để tiêm khi test.
  - `notifyPartner` gọi `sendPushTo` khi có `push` và đã cấu hình VAPID.
  - FE: `usePushSubscription() -> { supported, permission, subscribed, subscribe(), unsubscribe(), error }`.
  - `sw.js`: `push` → `showNotification(title, {body, icon:'pwa-192x192.png', badge, tag, data:{url}})`; `notificationclick` → focus tab có cùng scope, hoặc `clients.openWindow(url)`.

- [ ] **Step 1:** Viết test cho `sendPushTo` với `sender` giả và model được stub: một subscription OK, một subscription ném `{statusCode:410}`. Kết quả phải là `1`, và lệnh xoá được gọi đúng với endpoint thứ hai.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement backend. Cài `npm i web-push` trong `backend/`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Implement FE.
  - Chỉ gọi `Notification.requestPermission()` trong handler khi người dùng bật Switch.
  - Trạng thái `denied` thì hiện cách bật lại.
  - Trên iOS mà chưa ở chế độ standalone thì disable Switch và hiện lý do.
- [ ] **Step 6:** `cd love-story && npx eslint . && npx vite build` → pass.
- [ ] **Step 7:** Kiểm tra thủ công trên Chrome desktop:
  - Đặt VAPID trong `backend/.env`. Bật thông báo bằng tài khoản A.
  - Tài khoản B điểm danh: A nhận thông báo. Bấm vào thì mở `#/home`.
  - Gỡ subscription ở DevTools, rồi B viết note: trong DB, subscription cũ bị xoá sau lỗi 410.
- [ ] **Step 8:** Commit `feat: thông báo đẩy Web Push cho điểm danh, note, câu hỏi, thư và sự kiện`.

---

## Sau khi xong mỗi phase

- [ ] Deploy backend: push lên `main`, Render tự build. Thêm env mới trên Render dashboard trước khi deploy Phase 7.
- [ ] Deploy FE: `cd love-story && npm run deploy`.
- [ ] Kiểm tra trên điện thoại thật (Android Chrome và iOS Safari) với hai tài khoản LHKD và CNPT.
