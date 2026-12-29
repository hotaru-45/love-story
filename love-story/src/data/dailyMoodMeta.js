// `art`: mặt biểu cảm ở components/ui/Art.jsx, luôn đi kèm nhãn chữ.
export const DAILY_MOODS = [
  { key: 'happy', label: 'Vui', art: 'happy' },
  { key: 'loving', label: 'Yêu', art: 'love' },
  { key: 'calm', label: 'Bình yên', art: 'calm' },
  { key: 'tired', label: 'Mệt', art: 'tired' },
  { key: 'sad', label: 'Buồn', art: 'sad' },
  { key: 'missing', label: 'Nhớ nhau', art: 'miss' },
]

export const moodMeta = (key) => DAILY_MOODS.find((m) => m.key === key) || null
export const moodLabel = (key) => moodMeta(key)?.label || ''
