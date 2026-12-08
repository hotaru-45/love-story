import { Cake, CalendarDays, Coffee, Heart, Plane } from 'lucide-react'

export const EVENT_KINDS = [
  { key: 'date', label: 'Hẹn hò', Icon: Coffee },
  { key: 'trip', label: 'Chuyến đi', Icon: Plane },
  { key: 'birthday', label: 'Sinh nhật', Icon: Cake },
  { key: 'anniversary', label: 'Kỷ niệm', Icon: Heart },
  { key: 'other', label: 'Khác', Icon: CalendarDays },
]

export const eventKindMeta = (key) => EVENT_KINDS.find((k) => k.key === key) || EVENT_KINDS[EVENT_KINDS.length - 1]
