// Client GraphQL cho toàn bộ nội dung "Love Story" (chương kỷ niệm, ảnh, chat,
// cấu hình chung...) — thay thế dữ liệu tĩnh cũ ở `data/storyData.js`.
import { API_BASE_URL, COMPANY_CODE } from './api'
import { getToken, getTenant, notifyAuthExpired } from './auth'

const FILE_FRAGMENT = `_id FILE`

// Xem `backend/graphql/auth/index.js` — middleware `authentication()`/
// `check_tenant()` ném đúng các message này khi token thiếu/sai/hết hạn
// (>12h) hoặc tenant trong token không còn tồn tại (DB bị reset/đổi).
const AUTH_ERROR_MESSAGES = [
  'You are not authenticated!',
  'You are not authentication_master!',
  'tenant not exist',
]

async function graphqlRequest(query, variables) {
  const response = await fetch(`${API_BASE_URL}/graphql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      token: getToken() || '',
      tenant: getTenant() || '',
    },
    body: JSON.stringify({ query, variables }),
  })
  const json = await response.json().catch(() => null)
  if (json?.errors?.length) {
    const message = json.errors[0]?.message || 'Đã có lỗi xảy ra'
    if (AUTH_ERROR_MESSAGES.includes(message)) {
      notifyAuthExpired()
      throw new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.')
    }
    throw new Error(message)
  }
  return json?.data
}

// Ảnh gốc upload thẳng (không resize) nên có thể nặng vài MB — chèn transform
// Cloudinary ngay trên URL (không tốn thêm request) để giảm dung lượng: nén
// tự động + đổi sang định dạng nhẹ hơn (webp/avif) khi trình duyệt hỗ trợ +
// giới hạn chiều rộng tối đa, không phóng to ảnh nhỏ hơn.
const CLOUDINARY_TRANSFORM = 'f_auto,q_auto,w_1600,c_limit'

// Ảnh upload mới lưu trên Cloudinary — FILE đã là URL đầy đủ, dùng thẳng.
// FILE kiểu cũ ("story-chapters/uuid.png", trước khi đổi sang Cloudinary)
// vẫn phục vụ qua /load-file, xác thực bằng query string vì <img src> không
// gửi được header tuỳ biến. Xem `backend/router/utils/verifyToken.js`.
export function fileUrl(file) {
  if (!file?.FILE) return null
  if (/^https?:\/\//.test(file.FILE)) {
    // Chỉ ảnh mới chèn transform ảnh; âm thanh (/video/upload/) giữ nguyên.
    if (!file.FILE.includes('/image/upload/')) return file.FILE
    return file.FILE.replace('/image/upload/', `/image/upload/${CLOUDINARY_TRANSFORM}/`)
  }
  const params = new URLSearchParams({ token: getToken() || '', tenant: getTenant() || '' })
  return `${API_BASE_URL}/load-file/${file.FILE}?${params.toString()}`
}

// URL file âm thanh (ghi âm giọng nói): dùng nguyên, không chèn transform ảnh.
export function audioUrl(file) {
  if (!file?.FILE) return null
  return fileUrl(file)
}

export async function uploadImage(file, documentCode) {
  const formData = new FormData()
  formData.append('document_code', documentCode)
  formData.append('file', file)

  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: 'POST',
    headers: { token: getToken() || '', tenant: getTenant() || '' },
    body: formData,
  })
  const json = await response.json().catch(() => null)
  if (json?.error === 'Unauthorized') {
    notifyAuthExpired()
    throw new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.')
  }
  if (json?.error) throw new Error(json.error)
  const uploaded = json?.files?.[0]
  if (!uploaded?._id) throw new Error('Tải ảnh lên thất bại')
  return uploaded._id
}

const LOVE_STORY_PAGE_QUERY = `
  query LoveStoryPage {
    LoveStory_page {
      settings {
        _id couple_person1 couple_person2 start_date tagline
        anniversary_password secret_code
        love_quotes final_letter_intro final_letter_title final_letter_paragraphs final_letter_signature
        footer_made_by music_src track_title
        FILE_HERO_BACKGROUND { ${FILE_FRAGMENT} }
        FILE_FINAL_BACKGROUND { ${FILE_FRAGMENT} }
      }
      stories {
        _id date title content hidden_thought mood has_voice_note voice place_name lat lng locked sort_order
        FILE_IMAGE { ${FILE_FRAGMENT} }
        FILE_VOICE { ${FILE_FRAGMENT} }
      }
      gallery {
        _id caption sort_order
        FILE_SRC { ${FILE_FRAGMENT} }
      }
      chat {
        _id sender text time story_id sort_order
      }
    }
  }
`

export async function fetchLoveStoryPage() {
  const data = await graphqlRequest(LOVE_STORY_PAGE_QUERY)
  return data.LoveStory_page
}

// Dữ liệu trang chủ được hỏi sớm (utils/preloadHome.js); lần đọc đầu tiên lấy
// lại đúng request đó, các lần sau hỏi mới.
let warmPage = null
export function warmLoveStoryPage() {
  warmPage ??= fetchLoveStoryPage()
  warmPage.catch(() => {})
}
export function takeLoveStoryPage() {
  const page = warmPage ?? fetchLoveStoryPage()
  warmPage = null
  return page
}

const PUBLIC_SETTINGS_QUERY = `
  query LoveStoryPublicSettings($code_company: String!) {
    LoveStory_public_settings(code_company: $code_company) {
      couple_person1 couple_person2 start_date tagline
      FILE_HERO_BACKGROUND { ${FILE_FRAGMENT} }
    }
  }
`

// Dùng cho trang Login (chưa đăng nhập, chưa có token): chỉ tên, ngày, tagline,
// ảnh nền. KHÔNG trả anniversary_password hay secret_code (chỉ có sau đăng nhập).
export async function fetchPublicSettings() {
  const data = await graphqlRequest(PUBLIC_SETTINGS_QUERY, { code_company: COMPANY_CODE })
  return data.LoveStory_public_settings
}

const STORY_CHAPTER_FIELDS = `
  _id date title content hidden_thought mood has_voice_note voice place_name lat lng locked sort_order
  FILE_IMAGE { ${FILE_FRAGMENT} }
  FILE_VOICE { ${FILE_FRAGMENT} }
`

export async function createStoryChapter(input) {
  const data = await graphqlRequest(
    `mutation Create($date: String, $title: String, $content: String, $hidden_thought: String, $mood: String, $image: String, $has_voice_note: Boolean, $voice: String, $place_name: String, $lat: Float, $lng: Float, $clear_place: Boolean, $locked: Boolean, $sort_order: Int) {
      StoryChapter_create(date: $date, title: $title, content: $content, hidden_thought: $hidden_thought, mood: $mood, image: $image, has_voice_note: $has_voice_note, voice: $voice, place_name: $place_name, lat: $lat, lng: $lng, clear_place: $clear_place, locked: $locked, sort_order: $sort_order) { ${STORY_CHAPTER_FIELDS} }
    }`,
    input,
  )
  return data.StoryChapter_create
}

export async function updateStoryChapter(input) {
  const data = await graphqlRequest(
    `mutation Update($_id: ID!, $date: String, $title: String, $content: String, $hidden_thought: String, $mood: String, $image: String, $has_voice_note: Boolean, $voice: String, $place_name: String, $lat: Float, $lng: Float, $clear_place: Boolean, $locked: Boolean, $sort_order: Int) {
      StoryChapter_update(_id: $_id, date: $date, title: $title, content: $content, hidden_thought: $hidden_thought, mood: $mood, image: $image, has_voice_note: $has_voice_note, voice: $voice, place_name: $place_name, lat: $lat, lng: $lng, clear_place: $clear_place, locked: $locked, sort_order: $sort_order) { ${STORY_CHAPTER_FIELDS} }
    }`,
    input,
  )
  return data.StoryChapter_update
}

export async function deleteStoryChapter(_id) {
  const data = await graphqlRequest(`mutation Delete($_id: ID!) { StoryChapter_delete(_id: $_id) }`, { _id })
  return data.StoryChapter_delete
}

const GALLERY_PHOTO_FIELDS = `_id caption sort_order FILE_SRC { ${FILE_FRAGMENT} }`

export async function createGalleryPhoto(input) {
  const data = await graphqlRequest(
    `mutation Create($src: String, $caption: String, $sort_order: Int) {
      GalleryPhoto_create(src: $src, caption: $caption, sort_order: $sort_order) { ${GALLERY_PHOTO_FIELDS} }
    }`,
    input,
  )
  return data.GalleryPhoto_create
}

export async function updateGalleryPhoto(input) {
  const data = await graphqlRequest(
    `mutation Update($_id: ID!, $src: String, $caption: String, $sort_order: Int) {
      GalleryPhoto_update(_id: $_id, src: $src, caption: $caption, sort_order: $sort_order) { ${GALLERY_PHOTO_FIELDS} }
    }`,
    input,
  )
  return data.GalleryPhoto_update
}

export async function deleteGalleryPhoto(_id) {
  const data = await graphqlRequest(`mutation Delete($_id: ID!) { GalleryPhoto_delete(_id: $_id) }`, { _id })
  return data.GalleryPhoto_delete
}

const CHAT_MESSAGE_FIELDS = `_id sender text time story_id sort_order`

export async function createChatMessage(input) {
  const data = await graphqlRequest(
    `mutation Create($sender: String, $text: String, $time: String, $story_id: String, $sort_order: Int) {
      ChatMessage_create(sender: $sender, text: $text, time: $time, story_id: $story_id, sort_order: $sort_order) { ${CHAT_MESSAGE_FIELDS} }
    }`,
    input,
  )
  return data.ChatMessage_create
}

export async function updateChatMessage(input) {
  const data = await graphqlRequest(
    `mutation Update($_id: ID!, $sender: String, $text: String, $time: String, $story_id: String, $sort_order: Int) {
      ChatMessage_update(_id: $_id, sender: $sender, text: $text, time: $time, story_id: $story_id, sort_order: $sort_order) { ${CHAT_MESSAGE_FIELDS} }
    }`,
    input,
  )
  return data.ChatMessage_update
}

export async function deleteChatMessage(_id) {
  const data = await graphqlRequest(`mutation Delete($_id: ID!) { ChatMessage_delete(_id: $_id) }`, { _id })
  return data.ChatMessage_delete
}

const SETTINGS_FIELDS = `
  _id couple_person1 couple_person2 start_date tagline
  anniversary_password secret_code
  love_quotes final_letter_intro final_letter_title final_letter_paragraphs final_letter_signature
  footer_made_by music_src track_title
  FILE_HERO_BACKGROUND { ${FILE_FRAGMENT} }
  FILE_FINAL_BACKGROUND { ${FILE_FRAGMENT} }
`

export async function updateLoveStorySettings(input) {
  const data = await graphqlRequest(
    `mutation Update($couple_person1: String, $couple_person2: String, $start_date: String, $tagline: [String], $anniversary_password: String, $secret_code: String, $hero_background: String, $final_background: String, $love_quotes: [String], $final_letter_intro: [String], $final_letter_title: String, $final_letter_paragraphs: [String], $final_letter_signature: String, $footer_made_by: String, $music_src: String, $track_title: String) {
      LoveStorySettings_update(couple_person1: $couple_person1, couple_person2: $couple_person2, start_date: $start_date, tagline: $tagline, anniversary_password: $anniversary_password, secret_code: $secret_code, hero_background: $hero_background, final_background: $final_background, love_quotes: $love_quotes, final_letter_intro: $final_letter_intro, final_letter_title: $final_letter_title, final_letter_paragraphs: $final_letter_paragraphs, final_letter_signature: $final_letter_signature, footer_made_by: $footer_made_by, music_src: $music_src, track_title: $track_title) { ${SETTINGS_FIELDS} }
    }`,
    input,
  )
  return data.LoveStorySettings_update
}

// ---------------------------------------------------------------------------
// Điểm danh hằng ngày + note chung (xem backend/graphql/schema/CheckIns.* và
// SharedNotes.*). Ngày luôn do server tính theo giờ Việt Nam.
// ---------------------------------------------------------------------------

const CHECK_IN_FIELDS = `
  today year_start target_days full_days current_streak best_streak
  today_male today_female today_male_mood today_female_mood milestone_reached
  me { _id username full_name partner }
  days { date male female male_mood female_mood }
`

const SHARED_NOTE_FIELDS = `_id content color author_id author_partner author_name pinned created_at updated_at`

// Hai request riêng: một phần lỗi không kéo phần kia trắng theo.
export async function fetchCheckInStatus() {
  const data = await graphqlRequest(`query { CheckIn_status { ${CHECK_IN_FIELDS} } }`)
  return data.CheckIn_status
}

export async function fetchSharedNotes() {
  const data = await graphqlRequest(`query { Shared_notes { ${SHARED_NOTE_FIELDS} } }`)
  return data.Shared_notes || []
}

export async function checkInToday(mood) {
  const data = await graphqlRequest(
    `mutation($mood: String) { CheckIn_today(mood: $mood) { ${CHECK_IN_FIELDS} } }`,
    { mood: mood || null },
  )
  return data.CheckIn_today
}

export async function setCheckInMood(mood) {
  const data = await graphqlRequest(
    `mutation($mood: String!) { CheckIn_set_mood(mood: $mood) { ${CHECK_IN_FIELDS} } }`,
    { mood },
  )
  return data.CheckIn_set_mood
}

export async function createSharedNote({ content, color }) {
  const data = await graphqlRequest(
    `mutation($content: String!, $color: String) { SharedNote_create(content: $content, color: $color) { ${SHARED_NOTE_FIELDS} } }`,
    { content, color },
  )
  return data.SharedNote_create
}

export async function updateSharedNote({ _id, content, color }) {
  const data = await graphqlRequest(
    `mutation($_id: ID!, $content: String, $color: String) { SharedNote_update(_id: $_id, content: $content, color: $color) { ${SHARED_NOTE_FIELDS} } }`,
    { _id, content, color },
  )
  return data.SharedNote_update
}

export async function pinSharedNote(_id, pinned) {
  const data = await graphqlRequest(
    `mutation($_id: ID!, $pinned: Boolean!) { SharedNote_pin(_id: $_id, pinned: $pinned) { ${SHARED_NOTE_FIELDS} } }`,
    { _id, pinned },
  )
  return data.SharedNote_pin
}

export async function deleteSharedNote(_id) {
  await graphqlRequest(`mutation($_id: ID!) { SharedNote_delete(_id: $_id) }`, { _id })
}

export async function restoreSharedNote(_id) {
  const data = await graphqlRequest(
    `mutation($_id: ID!) { SharedNote_restore(_id: $_id) { ${SHARED_NOTE_FIELDS} } }`,
    { _id },
  )
  return data.SharedNote_restore
}

// ── Thư hẹn giờ ──────────────────────────────────────────────────────────────
// Server trả content = null cho thư còn khoá khi người xem không phải người viết.
const TIME_CAPSULE_FIELDS = `_id title content author_partner author_name open_at days_left locked is_mine unread created_at FILE_VOICE { ${FILE_FRAGMENT} }`

export async function fetchTimeCapsules() {
  const data = await graphqlRequest(`query { Time_capsules { ${TIME_CAPSULE_FIELDS} } }`)
  return data.Time_capsules || []
}

export async function createTimeCapsule({ title, content, open_at, voice }) {
  const data = await graphqlRequest(
    `mutation($title: String!, $content: String!, $open_at: String!, $voice: String) { TimeCapsule_create(title: $title, content: $content, open_at: $open_at, voice: $voice) { ${TIME_CAPSULE_FIELDS} } }`,
    { title, content, open_at, voice },
  )
  return data.TimeCapsule_create
}

export async function updateTimeCapsule({ _id, title, content, open_at, voice }) {
  const data = await graphqlRequest(
    `mutation($_id: ID!, $title: String, $content: String, $open_at: String, $voice: String) { TimeCapsule_update(_id: $_id, title: $title, content: $content, open_at: $open_at, voice: $voice) { ${TIME_CAPSULE_FIELDS} } }`,
    { _id, title, content, open_at, voice },
  )
  return data.TimeCapsule_update
}

export async function deleteTimeCapsule(_id) {
  await graphqlRequest(`mutation($_id: ID!) { TimeCapsule_delete(_id: $_id) }`, { _id })
}

export async function markCapsuleRead(_id) {
  const data = await graphqlRequest(
    `mutation($_id: ID!) { TimeCapsule_mark_read(_id: $_id) { ${TIME_CAPSULE_FIELDS} } }`,
    { _id },
  )
  return data.TimeCapsule_mark_read
}

// ── Câu hỏi mỗi ngày ─────────────────────────────────────────────────────────
// partner_answer = null cho tới khi mình trả lời (server quyết định).
const DAILY_QUESTION_FIELDS = `date question my_answer partner_answered partner_answer my_guess my_guess_score partner_guess partner_guess_score can_guess`

export async function fetchDailyQuestion() {
  const data = await graphqlRequest(`query { Daily_question { ${DAILY_QUESTION_FIELDS} } }`)
  return data.Daily_question
}

export async function submitDailyAnswer(answer) {
  const data = await graphqlRequest(
    `mutation($answer: String!) { DailyAnswer_submit(answer: $answer) { ${DAILY_QUESTION_FIELDS} } }`,
    { answer },
  )
  return data.DailyAnswer_submit
}

// Đoán câu người kia sẽ trả lời hôm nay (khi mình đã trả lời, người kia chưa).
export async function submitGuess(guess) {
  const data = await graphqlRequest(
    `mutation($guess: String!) { DailyGuess_submit(guess: $guess) { ${DAILY_QUESTION_FIELDS} } }`,
    { guess },
  )
  return data.DailyGuess_submit
}

// Chấm lời người kia đoán về mình: 'right' | 'close' | 'wrong'.
export async function scoreGuess(score) {
  const data = await graphqlRequest(
    `mutation($score: String!) { DailyGuess_score(score: $score) { ${DAILY_QUESTION_FIELDS} } }`,
    { score },
  )
  return data.DailyGuess_score
}

// filter: 'all' | 'both' (cả hai cùng trả lời) | 'one' (chỉ một người)
export async function fetchAnswerHistory(before, limit = 20, filter = 'all') {
  const data = await graphqlRequest(
    `query($before: String, $limit: Int, $filter: String) { Daily_answers_history(before: $before, limit: $limit, filter: $filter) { date question male_answer female_answer male_at female_at male_late female_late } }`,
    { before: before || null, limit, filter },
  )
  return data.Daily_answers_history || []
}

// Trả lời bù một ngày đã qua (chỉ tài khoản nam).
export async function submitLateAnswer(date, answer) {
  const data = await graphqlRequest(
    `mutation($date: String!, $answer: String!) { DailyAnswer_submit_late(date: $date, answer: $answer) { date question male_answer female_answer male_at female_at male_late female_late } }`,
    { date, answer },
  )
  return data.DailyAnswer_submit_late
}

export async function fetchAnswerSummary() {
  const data = await graphqlRequest(
    `query { Daily_answers_summary { male_name female_name me_partner total_days both_days male_days female_days current_streak longest_streak first_date guess_total guess_right guess_close } }`,
  )
  return data.Daily_answers_summary
}

// ── Sự kiện đếm ngược ────────────────────────────────────────────────────────
const COUPLE_EVENT_FIELDS = `_id title kind date base_date days_left auto repeat_yearly remind_days_before`

export async function fetchUpcomingEvents(limit = 6) {
  const data = await graphqlRequest(
    `query($limit: Int) { Couple_events_upcoming(limit: $limit) { ${COUPLE_EVENT_FIELDS} } }`,
    { limit },
  )
  return data.Couple_events_upcoming || []
}

export async function createCoupleEvent({ title, date, kind, repeat_yearly, remind_days_before }) {
  const data = await graphqlRequest(
    `mutation($title: String!, $date: String!, $kind: String, $repeat_yearly: Boolean, $remind_days_before: Int) {
      CoupleEvent_create(title: $title, date: $date, kind: $kind, repeat_yearly: $repeat_yearly, remind_days_before: $remind_days_before) { ${COUPLE_EVENT_FIELDS} }
    }`,
    { title, date, kind, repeat_yearly, remind_days_before },
  )
  return data.CoupleEvent_create
}

export async function updateCoupleEvent({ _id, title, date, kind, repeat_yearly, remind_days_before }) {
  const data = await graphqlRequest(
    `mutation($_id: ID!, $title: String, $date: String, $kind: String, $repeat_yearly: Boolean, $remind_days_before: Int) {
      CoupleEvent_update(_id: $_id, title: $title, date: $date, kind: $kind, repeat_yearly: $repeat_yearly, remind_days_before: $remind_days_before) { ${COUPLE_EVENT_FIELDS} }
    }`,
    { _id, title, date, kind, repeat_yearly, remind_days_before },
  )
  return data.CoupleEvent_update
}

export async function deleteCoupleEvent(_id) {
  await graphqlRequest(`mutation($_id: ID!) { CoupleEvent_delete(_id: $_id) }`, { _id })
}

// ── Ngày này tháng trước ─────────────────────────────────────────────────────
export async function fetchOnThisDay() {
  const data = await graphqlRequest(
    `query { On_this_day { kind ref_id date months_ago title excerpt FILE_IMAGE { ${FILE_FRAGMENT} } } }`,
  )
  return (data.On_this_day || []).map((it) => ({ ...it, image: fileUrl(it.FILE_IMAGE) }))
}

// ── Những điều muốn làm cùng nhau ────────────────────────────────────────────
const BUCKET_ITEM_FIELDS = `_id title category done done_at done_note chapter_id sort_order created_at FILE_PHOTO { ${FILE_FRAGMENT} }`
const mapBucketItem = (it) => (it ? { ...it, photo: fileUrl(it.FILE_PHOTO) } : it)

export async function fetchBucketItems() {
  const data = await graphqlRequest(`query { Bucket_items { total done_count items { ${BUCKET_ITEM_FIELDS} } } }`)
  const list = data.Bucket_items || { items: [], total: 0, done_count: 0 }
  return { ...list, items: (list.items || []).map(mapBucketItem) }
}

export async function createBucketItem({ title, category }) {
  const data = await graphqlRequest(
    `mutation($title: String!, $category: String) { BucketItem_create(title: $title, category: $category) { ${BUCKET_ITEM_FIELDS} } }`,
    { title, category },
  )
  return mapBucketItem(data.BucketItem_create)
}

export async function updateBucketItem({ _id, title, category }) {
  const data = await graphqlRequest(
    `mutation($_id: ID!, $title: String, $category: String) { BucketItem_update(_id: $_id, title: $title, category: $category) { ${BUCKET_ITEM_FIELDS} } }`,
    { _id, title, category },
  )
  return mapBucketItem(data.BucketItem_update)
}

export async function deleteBucketItem(_id) {
  await graphqlRequest(`mutation($_id: ID!) { BucketItem_delete(_id: $_id) }`, { _id })
}

// Trả { item, chapter } — chapter là document chương thô (cùng field với Story_chapters) hoặc null.
export async function completeBucketItem({ _id, done_at, photo, note, make_chapter }) {
  const data = await graphqlRequest(
    `mutation($_id: ID!, $done_at: String, $photo: String, $note: String, $make_chapter: Boolean) {
      BucketItem_complete(_id: $_id, done_at: $done_at, photo: $photo, note: $note, make_chapter: $make_chapter) {
        item { ${BUCKET_ITEM_FIELDS} }
        chapter { ${STORY_CHAPTER_FIELDS} }
      }
    }`,
    { _id, done_at, photo, note, make_chapter },
  )
  const r = data.BucketItem_complete
  return { item: mapBucketItem(r.item), chapter: r.chapter }
}

export async function uncompleteBucketItem(_id) {
  const data = await graphqlRequest(
    `mutation($_id: ID!) { BucketItem_uncomplete(_id: $_id) { ${BUCKET_ITEM_FIELDS} } }`,
    { _id },
  )
  return mapBucketItem(data.BucketItem_uncomplete)
}

// ── Cái chạm (ping) ──────────────────────────────────────────────────────────
const PING_STATUS_FIELDS = `sent_today { kind count } received_today { kind count } unseen last_received_at`

export async function fetchPingStatus() {
  const data = await graphqlRequest(`query { Ping_status { ${PING_STATUS_FIELDS} } }`)
  return data.Ping_status
}

export async function sendPing(kind) {
  const data = await graphqlRequest(`mutation($kind: String!) { Ping_send(kind: $kind) { ${PING_STATUS_FIELDS} } }`, { kind })
  return data.Ping_send
}

export async function markPingsSeen() {
  const data = await graphqlRequest(`mutation { Ping_mark_seen { ${PING_STATUS_FIELDS} } }`)
  return data.Ping_mark_seen
}

// ── Một năm của mình ─────────────────────────────────────────────────────────
const PREFERENCE_FIELDS = `
  can_save
  values { theme hue backdrop ambience headingFont music reducedMotion performanceMode }
`

export async function fetchPreferences() {
  const data = await graphqlRequest(`query { Preferences_mine { ${PREFERENCE_FIELDS} } }`)
  return data.Preferences_mine
}

// `change`: chỉ các mục vừa đổi.
export async function savePreferences(change) {
  const data = await graphqlRequest(
    `mutation (
      $theme: String, $hue: Int, $backdrop: String, $ambience: String, $headingFont: String
      $music: Boolean, $reducedMotion: Boolean, $performanceMode: Boolean
    ) {
      Preferences_save(
        theme: $theme, hue: $hue, backdrop: $backdrop, ambience: $ambience, headingFont: $headingFont
        music: $music, reducedMotion: $reducedMotion, performanceMode: $performanceMode
      ) { ${PREFERENCE_FIELDS} }
    }`,
    change,
  )
  return data.Preferences_save
}

export async function fetchWrapped() {
  const data = await graphqlRequest(`query { Wrapped_summary {
    male_name female_name start_date today days_together
    checkin_full_days checkin_best_streak
    moods_male { mood count } moods_female { mood count }
    answers_both_days answers_total
    favorite_answer { date question male_answer female_answer }
    notes_count notes_by_male notes_by_female photos_count chapters_count chat_count
    bucket_done bucket_total capsules_count pings_total guess_rate
    top_month { month count } places_count
  } }`)
  return data.Wrapped_summary
}

// ── Bản lưu trữ ──────────────────────────────────────────────────────────────
export async function fetchArchiveData() {
  const data = await graphqlRequest(`query { Archive_data }`)
  return JSON.parse(data.Archive_data)
}

// ── Thông báo đẩy (Web Push) ─────────────────────────────────────────────────
export async function fetchPushPublicKey() {
  const data = await graphqlRequest(`query { Push_public_key }`)
  return data.Push_public_key || null
}

export async function savePushSubscription({ endpoint, p256dh, auth }) {
  await graphqlRequest(
    `mutation($endpoint: String!, $p256dh: String!, $auth: String!) { PushSubscription_save(endpoint: $endpoint, p256dh: $p256dh, auth: $auth) }`,
    { endpoint, p256dh, auth },
  )
}

export async function removePushSubscription(endpoint) {
  await graphqlRequest(`mutation($endpoint: String!) { PushSubscription_remove(endpoint: $endpoint) }`, { endpoint })
}

// ── Trang ẩn "Anh nợ em" ─────────────────────────────────────────────────────
// Server trả lỗi DEBT_LOCKED khi tài khoản chưa trả lời đúng câu hỏi bí mật.
export const DEBT_LOCKED = 'DEBT_LOCKED'
const DEBT_ITEM_FIELDS = `_id title body reply reply_name reply_at icon author_partner author_name is_mine sort_order created_at`
const DEBT_INVITATION_FIELDS = `groom bride groom_family bride_family verse date_text lunar_text place_text closing`

export async function fetchDebtGate() {
  const data = await graphqlRequest(`query { Debt_gate { question unlocked } }`)
  return data.Debt_gate
}

export async function fetchDebtPage() {
  const data = await graphqlRequest(
    `query { Debt_page { me_partner can_write can_reply question invitation { ${DEBT_INVITATION_FIELDS} } items { ${DEBT_ITEM_FIELDS} } } }`,
  )
  return data.Debt_page
}

export async function unlockDebt(answer) {
  const data = await graphqlRequest(`mutation($answer: String!) { Debt_unlock(answer: $answer) { question unlocked } }`, { answer })
  return data.Debt_unlock
}

export async function lockDebt() {
  const data = await graphqlRequest(`mutation { Debt_lock { question unlocked } }`)
  return data.Debt_lock
}

export async function updateDebtGate({ question, answer }) {
  const data = await graphqlRequest(
    `mutation($question: String!, $answer: String!) { DebtGate_update(question: $question, answer: $answer) { question unlocked } }`,
    { question, answer },
  )
  return data.DebtGate_update
}

export async function updateDebtInvitation(input) {
  const data = await graphqlRequest(
    `mutation($groom: String, $bride: String, $groom_family: String, $bride_family: String, $verse: String, $date_text: String, $lunar_text: String, $place_text: String, $closing: String) {
      DebtInvitation_update(groom: $groom, bride: $bride, groom_family: $groom_family, bride_family: $bride_family, verse: $verse, date_text: $date_text, lunar_text: $lunar_text, place_text: $place_text, closing: $closing) { ${DEBT_INVITATION_FIELDS} }
    }`,
    input,
  )
  return data.DebtInvitation_update
}

export async function createDebtItem({ title, body, icon }) {
  const data = await graphqlRequest(
    `mutation($title: String!, $body: String, $icon: String) { DebtItem_create(title: $title, body: $body, icon: $icon) { ${DEBT_ITEM_FIELDS} } }`,
    { title, body, icon },
  )
  return data.DebtItem_create
}

export async function updateDebtItem({ _id, title, body, icon }) {
  const data = await graphqlRequest(
    `mutation($_id: ID!, $title: String, $body: String, $icon: String) { DebtItem_update(_id: $_id, title: $title, body: $body, icon: $icon) { ${DEBT_ITEM_FIELDS} } }`,
    { _id, title, body, icon },
  )
  return data.DebtItem_update
}

// Lời em viết lại dưới một món nợ; reply rỗng = gỡ lời.
export async function saveDebtReply({ _id, reply }) {
  const data = await graphqlRequest(
    `mutation($_id: ID!, $reply: String!) { DebtReply_save(_id: $_id, reply: $reply) { ${DEBT_ITEM_FIELDS} } }`,
    { _id, reply },
  )
  return data.DebtReply_save
}

export async function deleteDebtItem(_id) {
  await graphqlRequest(`mutation($_id: ID!) { DebtItem_delete(_id: $_id) }`, { _id })
}
