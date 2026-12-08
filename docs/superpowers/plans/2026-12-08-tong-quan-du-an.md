# Love Story — Tổng quan dự án & kế hoạch tiếp theo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nắm nhanh dự án đang có gì, chạy theo luồng nào, đang ở trạng thái nào, rồi dọn các lỗi/nợ kỹ thuật đã tìm thấy khi đọc code.

**Architecture:** Monorepo 2 phần độc lập. `love-story/` là SPA React (HashRouter) deploy lên GitHub Pages. `backend/` là server Node thuần (`http` + `find-my-way`) phục vụ GraphQL + upload, chạy Docker trên Render free, dữ liệu ở MongoDB Atlas, ảnh ở Cloudinary, mail qua Gmail SMTP. GitHub Actions giữ backend thức và kích hoạt mail nhắc lúc 18:00.

**Tech Stack:** FE: React 19, Vite 8, Tailwind 4, antd 6, framer-motion, dayjs, react-router 7. BE: Node 24, graphql 16 + @graphql-tools, mongoose 9, jws (JWT HS256), luxon, nodemailer, cron, formidable, Cloudinary.

**Spec:** Không có spec riêng. Tài liệu này được viết từ code ở commit `38f82c5` (08/12/2026).

---

## 1. Bản đồ thư mục

```
LoveStory/
├── render.yaml                    # Render Blueprint: deploy backend/ (Docker, free)
├── .github/workflows/
│   ├── keep-awake.yml             # ping /healthz mỗi 10 phút
│   └── checkin-reminder.yml       # 11:00 UTC (18:00 VN) → POST /cron/checkin-reminder
├── backend/
│   ├── server.js                  # khởi động: connectBase → seed → listen + cron 18–23h
│   ├── router/index.js            # bảng route (healthz, graphql, upload, load-file, cron)
│   ├── router/controllers/        # graphql.js, upload.js, loadFile.js, cronReminder.js
│   ├── graphql/schema/*.gql|.js   # type + resolver, tự nạp mọi file trong thư mục
│   ├── graphql/auth/index.js      # middleware: check_tenant, authentication, check_company
│   ├── graphql/utils/             # coupleDate (giờ VN), coupleMember, passwordHash, ...
│   ├── models/index.js            # model theo tenant: DB = `${NAME_APP}_${tenant}`
│   ├── models/schemas/T2xxx_*.js  # schema nghiệp vụ Love Story (T0xxx/T1xxx = khung cũ)
│   ├── services/                  # checkinReminder.js, noteNotify.js
│   ├── seed/                      # seedLoveStoryContent (nội dung + ảnh), seedCouple (2 tài khoản + 345 ngày)
│   └── utils/                     # mailer.js, cloudinary.js
└── love-story/
    └── src/
        ├── main.jsx               # đánh thức backend (/healthz) rồi render
        ├── App.jsx                # route "/" = Login, "/home" = Experience (bọc 4 provider)
        ├── pages/Login, pages/Experience.jsx
        ├── components/            # mỗi section 1 file; *Provider.jsx = state toàn cục
        ├── hooks/                 # context + useLocalStorage, useTypewriter, ...
        ├── utils/api.js           # API_BASE_URL, login
        ├── utils/loveStoryApi.js  # client GraphQL cho mọi nội dung + fileUrl()
        └── data/loveLetterData.js # thư tháng (vẫn hardcode ở FE)
```

## 2. Các luồng chính

### 2.1 Đăng nhập

```mermaid
sequenceDiagram
  participant U as Trình duyệt
  participant FE as love-story (GH Pages)
  participant BE as backend (Render)
  participant DB as MongoDB
  FE->>BE: GET /healthz (no-cors, đánh thức Render)
  FE->>BE: query LoveStory_public_settings(code_company:"LOVESTORY")
  BE->>DB: Companies → tenant "lovestory" → settings
  BE-->>FE: tên cặp đôi, start_date, tagline, ảnh hero, anniversary_password
  U->>FE: username + password
  FE->>BE: query login(code_company, username, password)
  BE->>DB: Users(tenant) + verifyPassword + BlockLoginAccess
  BE-->>FE: token (JWS HS256, secret = SECRET_TOKEN + tenant) + id_tenant
  FE->>FE: localStorage love-story-token / love-story-tenant → /#/home
```

- Mọi request sau đó gửi header `token` + `tenant`. Resolver kiểm tra qua `auth.check_tenant()` rồi `auth.authentication()`: chữ ký đúng **và** `iat` trong vòng 12 giờ.
- Hết hạn: BE ném `You are not authenticated!` → `loveStoryApi.graphqlRequest` gọi `notifyAuthExpired()` → `AuthExpiryWatcher` trong `App.jsx` đưa về `/`.
- Có 3 tài khoản cùng tenant `lovestory`:
  - `love`: seed trong `server.js`, mật khẩu cứng `123456`, `partner = ''`. Chỉ xem được, không điểm danh được.
  - `LHKD`: nam, `auto_check_in: true`.
  - `CNPT`: nữ.
  - Hai tài khoản `LHKD` và `CNPT` được seed trong `seed/seedCouple.js` với mật khẩu lấy từ env `COUPLE_PASSWORD`.

### 2.2 Tải trang chính (`/home`)

Thứ tự provider: `PreferencesProvider` (localStorage) → `LoveStoryDataProvider` → `DailyProvider` → `UnlockProvider` (localStorage) → `Experience`.

- **LoveStoryDataProvider** gọi đúng 1 query `LoveStory_page { settings stories gallery chat }`. Mỗi field con tự query theo `context.tenant`. Kết quả được map sang camelCase, còn ảnh đi qua `fileUrl()`:
  - URL Cloudinary: chèn thêm `f_auto,q_auto,w_1600,c_limit`.
  - File cũ: đọc qua `/load-file/...?token=&tenant=`.

  Sau mỗi lần thêm/sửa/xoá, provider tự patch state cục bộ, không tải lại toàn trang.
- **DailyProvider** cứ 30 giây (và mỗi khi quay lại tab) gọi `CheckIn_status` + `Shared_notes`. Biến `genRef`/`busyRef` dùng để bỏ kết quả poll đã cũ khi vừa có thao tác ghi.
- Các section xếp theo thứ tự cuộn và được lazy-load: HomeIntro → DailyCheckIn → StoryEngine → TimelineMap → UnlockSystem → MemoryGallery → ScrollDepthUnlocker → ChatReplay → SharedNotes → FinalLetter. Hai nút nổi là MonthlyLoveLetter và MusicToggle. Ngoài ra còn MemoryAssistant, SettingsPanel (gồm các editor nội dung) và StoryViewer.

### 2.3 Chương bí mật (unlock)

Chương có `locked: true` sẽ bị ẩn cho tới khi `UnlockProvider.unlock(id)` được gọi. Có 4 cách mở:

- bấm logo 5 lần (HomeIntro);
- bấm trái tim ẩn (TimelineMap);
- cuộn tới sentinel (ScrollDepthUnlocker);
- nhập `secret_code` (UnlockSystem).

Trạng thái mở chỉ lưu trong localStorage `love-story-unlocks`, hoàn toàn ở client.

### 2.4 Điểm danh hằng ngày

```mermaid
flowchart LR
  A[CheckIn_status / CheckIn_today] --> B[applyAutoCheckIns: user auto_check_in<br/>upsert hôm nay, 1 lần/ngày/tiến trình]
  B --> C[Đọc toàn bộ check-ins → gom theo ngày]
  C --> D[full_days, current_streak, best_streak,<br/>today_male/female, milestone_reached ≥365]
```

- "Ngày" luôn tính theo giờ `Asia/Ho_Chi_Minh` ở server (`graphql/utils/coupleDate.js`).
- Mỗi người mỗi ngày có đúng 1 bản ghi nhờ unique index `{date, partner}` và upsert `$setOnInsert`. Một ngày "đủ" là ngày có cả `male` lẫn `female`.
- Seed sẵn 345 ngày đủ, kết thúc vào hôm trước ngày seed, để còn 20 ngày là tròn 365. Khi chạm mốc, FE hiện `YearCelebration`.
- Lịch tim ở FE chia theo "tháng yêu" (vd. 24/12 → 23/01), tổng cộng 12 tháng.

### 2.5 Note chung

- `SharedNote_create`, `_update`, `_pin`, `_delete` (xoá mềm), `_restore`.
- Ai cũng xem và ghim được, nhưng chỉ người viết mới sửa, xoá hoặc khôi phục được note của mình.
- Tối đa 1000 ký tự. Có 5 màu `rose|gold|lilac|mint|sky`. Danh sách trả tối đa 300 note.
- Khi tài khoản nữ tạo note, `services/noteNotify.js` gửi mail tới `NOTIFY_TO` ở nền, không chặn request.

### 2.6 Mail nhắc điểm danh (18:00 VN)

```mermaid
flowchart TD
  GH[GitHub Actions 11:00 UTC<br/>retry 5 lần, 30s] -->|x-cron-secret| EP[POST /cron/checkin-reminder]
  CR[CronJob trong server<br/>mỗi 15' từ 18:00–23:45 VN] --> RUN
  EP --> RUN[runCheckinReminder]
  RUN --> K{đủ điều kiện?<br/>REMINDER_TO, SMTP, ≥18h,<br/>nữ chưa điểm danh,<br/>last_reminder_date ≠ hôm nay}
  K -- không --> R[trả reason]
  K -- có --> M[đánh dấu atomic → gửi mail<br/>lỗi gửi thì gỡ đánh dấu]
```

- `?test=1`: gửi bản thử tới `NOTIFY_TO` mà không kiểm tra hay đánh dấu gì.
- `?force=1`: bỏ qua điều kiện giờ.

### 2.7 Upload ảnh

Luồng xử lý:

1. FE gửi `POST /upload` (multipart, header `token` + `tenant`).
2. BE đẩy file lên Cloudinary.
3. BE lưu bản ghi `UploadFiles { FILE: secureUrl }` và trả về `_id`.
4. FE truyền `_id` đó vào trường `image` / `src` / `hero_background` của mutation tương ứng.
5. Khi đọc, resolver `FILE_*` dùng `resolveUploadFile` để đổi id thành `{_id, FILE}`.

Riêng thư mục `love-story-settings/` dưới `/load-file` được để public, vì trang Login cần hiện ảnh nền trước khi có token.

### 2.8 Deploy & vận hành

| Thành phần | Nơi chạy | Cách deploy | Ghi chú |
|---|---|---|---|
| FE | GitHub Pages `hotaru-45.github.io/love-story/` | `cd love-story && npm run deploy` (gh-pages) | `VITE_API_URL` lấy từ `.env.production` |
| BE | Render free `lovestory-backend` | Blueprint `render.yaml`, Docker `node:24-slim` | Ngủ sau 15' không có request; `keep-awake.yml` ping mỗi 10' (tốn ~744/750 giờ free mỗi tháng) |
| DB | MongoDB Atlas | — | Tên DB `nexora_lovestory`, `nexora_master` (giới hạn 38 byte) |
| Ảnh | Cloudinary | — | Ổ đĩa Render bị xoá sau mỗi lần deploy/restart nên không lưu ảnh local |
| Mail | Gmail SMTP (App Password) | — | `SMTP_USER`, `SMTP_PASS`, `REMINDER_TO`, `NOTIFY_TO` |

GitHub sẽ tự tắt các workflow chạy theo lịch nếu repo không có commit nào trong 60 ngày. Khi đó cả keep-awake lẫn mail nhắc 18h đều dừng.

## 3. Tình trạng hiện tại (đo lúc viết)

| Hạng mục | Kết quả |
|---|---|
| `love-story`: `vite build` | ✅ Build thành công trong 4.5 giây. Chunk `antd` nặng 842 kB (gzip 269 kB) |
| `love-story`: `eslint .` | ❌ 3 lỗi `react-hooks/set-state-in-effect` ở `GalleryPhotoEditor.jsx:17`, `LoveStoryDataProvider.jsx:87`, `StoryChapterEditor.jsx:87` |
| Test tự động | ⚠️ Không có ở cả FE lẫn BE (không có script `test`) |
| Backend nạp module | ✅ `CheckIns.js`, `checkinReminder.js` require được |
| Tính năng gần nhất | Điểm danh + note chung + mail nhắc (7dbd357), mail báo note + chế độ gửi thử (6eb874d), lịch 12 tháng yêu + bỏ ô ngày ở Login + keep-awake (38f82c5) |

## 4. Rủi ro & nợ kỹ thuật tìm thấy

1. **Tài khoản `love` / `123456` đang được công khai.** Mật khẩu nằm trong `server.js:89` và cả 3 file README, trong khi repo là public (README ghi rõ điều này). Tài khoản này có `is_super_admin` và qua được `authentication()`, nên sửa hoặc xoá được mọi chương, ảnh, chat, settings. Cần kiểm tra trên production xem mật khẩu đã được đổi chưa.
2. **`LoveStory_public_settings` vẫn trả `anniversary_password` khi chưa đăng nhập.** Commit 38f82c5 đã bỏ ô nhập ngày ở trang Login nên FE không còn dùng giá trị này, nhưng API vẫn lộ ra.
3. **Mọi tài khoản đã đăng nhập đều sửa được toàn bộ nội dung.** Hiện không có phân quyền theo `partner` hay `permission`.
4. **`LOVE_LETTER_CONFIG.forceShow: true`** trong `data/loveLetterData.js`. Chú thích trong file ghi "Nhớ để `false` khi lên thật", nên hiện thư tháng hiện mọi ngày thay vì chỉ vào ngày kỷ niệm.
5. **README đã lỗi thời.** Root README vẫn nhắc nhập "ngày `24/12/2025`" lúc đăng nhập và file `src/data/storyData.js`, nhưng cả hai đều không còn. README cũng chưa nói gì về điểm danh, note, mail hay các biến env mới.
6. **Logic chuỗi ngày (`buildStatus`) và điều kiện gửi mail nhắc chưa có test.** Đây lại là chỗ dễ sai nhất, vì dính tới múi giờ, ranh giới ngày và chống gửi trùng.
7. **Còn nhiều phần thừa từ khung backend multi-tenant cũ:** `Companies`, `UserMasters`, `SystemLogs`, `RoleControl`, route `/master`, `/_next`, dependency `xlsx`. Chúng không gây lỗi nhưng làm tăng diện tấn công và khiến code khó đọc.
8. `applyAutoCheckIns` cache theo từng tiến trình. Nếu bật `CLUSTER` thì mỗi worker chạy riêng, nhưng vì là upsert nên kết quả vẫn đúng. Hiện tại thì ổn.

## Global Constraints

- Ngày điểm danh luôn tính ở server theo `Asia/Ho_Chi_Minh`, định dạng `yyyy-MM-dd`.
- Mã công ty `LOVESTORY`, tenant `lovestory` (không đổi, vì là tên DB).
- Không đưa mật khẩu hay secret vào code, vì repo là public. Dùng env và `render.yaml` với `sync: false`.
- `TARGET_DAYS = 365`. Mỗi ngày gửi tối đa 1 mail nhắc.
- Ngôn ngữ UI và chú thích: tiếng Việt.

## Review Focus

1. Ranh giới ngày quanh 00:00 giờ VN (tức 17:00 UTC hôm trước): điểm danh lúc 23:59 và 00:01 phải rơi vào 2 ngày khác nhau, và chuỗi hiện tại không được đứt chỉ vì hôm nay chưa ai bấm.
2. Hai lần gọi `runCheckinReminder` cùng lúc (GitHub Actions và cron nội bộ) chỉ được gửi 1 mail.
3. Token hết hạn giữa lúc đang poll 30 giây: phải quay về Login, không được kẹt ở màn lỗi.
4. Gọi API khi chưa có token, hoặc dùng tài khoản `partner = ''`: không được ghi dữ liệu điểm danh, và không được lộ dữ liệu riêng tư ở endpoint public.
5. Lần mở trang đầu tiên khi Render vừa thức dậy (~20–60 giây): Login không được báo sai mật khẩu chỉ vì request bị timeout.

---

## Kế hoạch tiếp theo

### Task 1: Khoá tài khoản công khai và chặn rò `anniversary_password`

**Files:**
- Modify: `backend/server.js:85-117` (`seedCoupleAccount`)
- Modify: `backend/graphql/schema/LoveStorySettings.gql` (type `LoveStoryPublicSettings`)
- Modify: `love-story/src/utils/loveStoryApi.js` (`PUBLIC_SETTINGS_QUERY`)
- Test: `backend/test/publicSettings.test.js`

**Interfaces:**
- Produces: `LoveStoryPublicSettings { couple_person1 couple_person2 start_date tagline FILE_HERO_BACKGROUND }`, không còn `anniversary_password`.

- [ ] **Step 1:** Thêm `"test": "node --test test/"` vào `backend/package.json`. Viết test `public settings không lộ anniversary_password`: dùng `graphql.buildSchema` trên typeDefs đã merge, rồi assert `getType('LoveStoryPublicSettings').getFields()` không có key `anniversary_password`.
- [ ] **Step 2:** Chạy `cd backend && npm test`. Kỳ vọng: FAIL.
- [ ] **Step 3:** Bỏ field khỏi type `.gql` và khỏi `PUBLIC_SETTINGS_QUERY` ở FE.
- [ ] **Step 4:** Trong `seedCoupleAccount`, chỉ tạo user `love` khi có env `VIEWER_PASSWORD`. Nếu không có env thì bỏ qua và ghi log lỗi, giống cách `seedCouple.js` xử lý `COUPLE_PASSWORD`. Xoá hằng `COUPLE_PASSWORD = '123456'` và khai báo `VIEWER_PASSWORD` (`sync: false`) trong `render.yaml` cùng `ex.env`.
- [ ] **Step 5:** `npm test` phải PASS. `cd love-story && npx vite build` phải build thành công.
- [ ] **Step 6:** Commit `fix: bỏ mật khẩu cứng tài khoản xem và không trả anniversary_password ở API public`.
- [ ] **Step 7 (thủ công, do bạn làm):** Đổi mật khẩu user `love` trên Atlas production, hoặc xoá hẳn user này.

### Task 2: Test cho logic điểm danh và mail nhắc

**Files:**
- Modify: `backend/graphql/schema/CheckIns.js`: tách hàm thuần `computeStats(rows: {date, partner}[], today: string) -> {full_days, current_streak, best_streak, today_male, today_female, milestone_reached, days}` rồi export ra để test. `buildStatus` gọi lại hàm này.
- Test: `backend/test/checkInStats.test.js`

**Interfaces:**
- Consumes: `fromKey`, `toKey` trong `graphql/utils/coupleDate.js`.
- Produces: `computeStats` như trên. Kết quả của `CheckIn_status` không đổi.

- [ ] **Step 1:** Viết các test:
  - 3 ngày đủ liên tiếp kết thúc hôm qua, hôm nay chưa ai bấm → `current_streak === 3`.
  - Hôm nay chỉ `male` → `today_male === true`, `full_days` không tăng.
  - Các ngày đủ `2026-01-01..03` và `2026-01-05` → `best_streak === 3`.
  - 365 ngày đủ → `milestone_reached === true`.
- [ ] **Step 2:** Chạy `npm test`. Kỳ vọng: FAIL vì `computeStats` chưa được export.
- [ ] **Step 3:** Tách logic đếm ra khỏi `buildStatus` thành `computeStats`, giữ nguyên thuật toán.
- [ ] **Step 4:** `npm test` phải PASS.
- [ ] **Step 5:** Commit `test: tách computeStats và thêm test chuỗi điểm danh`.

### Task 3: Sửa lint FE và cờ `forceShow`

**Files:**
- Modify: `love-story/src/components/GalleryPhotoEditor.jsx:17`, `StoryChapterEditor.jsx:87`, `LoveStoryDataProvider.jsx:87`
- Modify: `love-story/src/data/loveLetterData.js` (`forceShow: false`)

- [ ] **Step 1:** Ở hai editor, bỏ `useEffect` reset state. Thay vào đó gắn `key={story?.id ?? 'new'}` (hoặc `key` của ảnh) cho component form để React tự remount khi mở modal. Ở `LoveStoryDataProvider`, chuyển việc set state sang callback của promise, hoặc khởi tạo state `loading` bằng giá trị đầu.
- [ ] **Step 2:** Đặt `forceShow: false`.
- [ ] **Step 3:** `cd love-story && npx eslint .` phải ra `0 problems`, và `npx vite build` phải build thành công.
- [ ] **Step 4:** Kiểm tra thủ công: mở sửa chương A, đóng, mở chương B, thì ảnh preview và form phải là của B.
- [ ] **Step 5:** Commit `fix: sửa lỗi lint set-state-in-effect, tắt forceShow thư tháng`.

### Task 4: Cập nhật README theo thực tế

**Files:**
- Modify: `README.md`, `backend/README.md`, `love-story/README.md`

- [ ] **Step 1:** Bỏ phần nhập ngày lúc đăng nhập và mọi chỗ nhắc `storyData.js`. Thay `love/123456` bằng hướng dẫn đặt `VIEWER_PASSWORD` / `COUPLE_PASSWORD`.
- [ ] **Step 2:** Thêm mục "Điểm danh, note, mail nhắc": liệt kê env (`COUPLE_PASSWORD`, `CRON_SECRET`, `SMTP_USER`, `SMTP_PASS`, `REMINDER_TO`, `NOTIFY_TO`, `SITE_URL`) và 2 secret GitHub (`BACKEND_URL`, `CRON_SECRET`). Ghi chú thêm về giới hạn 60 ngày không commit thì workflow bị tắt.
- [ ] **Step 3:** Thêm link tới tài liệu tổng quan này.
- [ ] **Step 4:** Commit `docs: cập nhật README theo luồng đăng nhập và tính năng điểm danh`.

### Task 5 (tuỳ chọn): Dọn phần thừa từ khung backend cũ

Chỉ làm sau khi Task 1–2 đã có test bảo vệ.

**Files:**
- Remove: route `/master`, `/_next/*`, `/config.env` trong `backend/router/index.js`. Xoá các schema GraphQL không dùng (`Companies`, `UserMasters`, `SystemLogs`, `Log`) nếu FE không gọi tới. Kiểm tra bằng `grep -rn "Companies\|UserMasters\|System_logs" love-story/src`, kỳ vọng không có kết quả.
- Modify: bỏ dependency `xlsx` nếu chỉ `SystemLogs` dùng.

- [ ] **Step 1:** Grep xác nhận FE không dùng các thành phần định xoá.
- [ ] **Step 2:** Xoá từng phần, sau mỗi lần xoá chạy `npm test` và `node -e "require('./router')"`.
- [ ] **Step 3:** Chạy local `npm run dev`, đăng nhập và mở trang `/home`: phải tải đủ các section.
- [ ] **Step 4:** Commit `chore: gỡ route và schema thừa từ khung backend cũ`.
