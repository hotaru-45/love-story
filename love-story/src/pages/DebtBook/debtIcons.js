import { Baby, Camera, Church, Feather, Gem, HandHeart, House, Mail, Plane, Sunset } from 'lucide-react'
import { GownIcon, SuitIcon } from './WeddingAttire'

// key khớp DEBT_ICONS ở backend/graphql/utils/debtBook.js
export const DEBT_ICON_LIST = [
  { key: 'church', Icon: Church, label: 'Lễ cưới' },
  { key: 'invitation', Icon: Mail, label: 'Thiệp' },
  { key: 'ring', Icon: Gem, label: 'Nhẫn' },
  { key: 'dress', Icon: GownIcon, label: 'Váy cưới' },
  { key: 'suit', Icon: SuitIcon, label: 'Vest' },
  { key: 'photo', Icon: Camera, label: 'Ảnh' },
  { key: 'home', Icon: House, label: 'Nhà' },
  { key: 'honeymoon', Icon: Plane, label: 'Chuyến đi' },
  { key: 'baby', Icon: Baby, label: 'Con' },
  { key: 'aging', Icon: Sunset, label: 'Về già' },
  { key: 'promise', Icon: HandHeart, label: 'Lời hứa' },
  { key: 'other', Icon: Feather, label: 'Khác' },
]

const BY_KEY = Object.fromEntries(DEBT_ICON_LIST.map((i) => [i.key, i]))
export const debtIcon = (key) => BY_KEY[key] || BY_KEY.other
