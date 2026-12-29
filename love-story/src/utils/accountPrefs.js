// Ghép cài đặt trên máy với cài đặt của tài khoản. Trong bản trên máy: `owner` = tài
// khoản đang giữ bản này, `unsaved` = các mục đã đổi nhưng tài khoản chưa nhận được.
// `defaults`: giá trị của mọi mục khi chưa ai chỉnh.

export const SAVE_NOTES = {
  ok: 'Lưu theo tài khoản: đăng nhập ở máy nào cũng giống nhau. Mỗi người một kiểu riêng.',
  failed: 'Chưa lưu được lên tài khoản. Lựa chọn vẫn giữ trên máy và sẽ được gửi lại sau.',
  device: 'Tài khoản này chỉ để xem nên lựa chọn chỉ lưu trên máy này.',
}

// Máy vừa đổi sang tài khoản khác: không mang cài đặt của người trước theo.
export function claimPrefs(prefs, userId, defaults) {
  if (prefs.owner === userId) return prefs
  // Bản cũ tự bật hai mục giảm hiệu ứng tuỳ máy, không phải người dùng chọn: bỏ đi.
  if (!prefs.owner) return { ...prefs, reducedMotion: defaults.reducedMotion, performanceMode: defaults.performanceMode, ...prefs.unsaved }
  return { ...prefs, ...defaults, owner: userId, unsaved: null }
}

export function mergeAccount(prefs, userId, { can_save: canSave, values }, defaults) {
  const mine = claimPrefs(prefs, userId, defaults)
  if (!canSave) return { ...mine, owner: userId, unsaved: null }
  const saved = Object.fromEntries(Object.keys(defaults).filter((key) => values?.[key] != null).map((key) => [key, values[key]]))
  if (Object.keys(saved).length) return { ...mine, ...(mine.owner ? null : defaults), ...saved, ...mine.unsaved, owner: userId }
  if (mine.owner) return mine
  // Lựa chọn từ hồi còn lưu theo máy: đưa lên tài khoản.
  const chosen = Object.keys(defaults).filter((key) => mine[key] != null && mine[key] !== defaults[key])
  const unsaved = { ...Object.fromEntries(chosen.map((key) => [key, mine[key]])), ...mine.unsaved }
  return { ...mine, owner: userId, unsaved: Object.keys(unsaved).length ? unsaved : null }
}

// Tài khoản đã nhận `sent`; mục nào vừa đổi tiếp trong lúc gửi thì vẫn chờ lưu.
export function markSaved(prefs, sent) {
  const rest = Object.entries(prefs.unsaved || {}).filter(([key, value]) => sent[key] !== value)
  return { ...prefs, unsaved: rest.length ? Object.fromEntries(rest) : null }
}
