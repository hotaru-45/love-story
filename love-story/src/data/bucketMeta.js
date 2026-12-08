import { House, Plane, Sparkles, Star, UtensilsCrossed } from 'lucide-react'

export const BUCKET_CATEGORIES = [
  { key: 'travel', label: 'Du lịch', Icon: Plane },
  { key: 'food', label: 'Ăn uống', Icon: UtensilsCrossed },
  { key: 'experience', label: 'Trải nghiệm', Icon: Sparkles },
  { key: 'home', label: 'Ở nhà', Icon: House },
  { key: 'other', label: 'Khác', Icon: Star },
]

export const bucketCategoryMeta = (key) => BUCKET_CATEGORIES.find((c) => c.key === key) || BUCKET_CATEGORIES[4]

// Gợi ý cho danh sách trống — bấm là thêm ngay.
export const BUCKET_SUGGESTIONS = [
  { title: 'Ngắm bình minh cùng nhau', category: 'experience' },
  { title: 'Nấu một bữa cho nhau', category: 'food' },
  { title: 'Đi Đà Lạt', category: 'travel' },
  { title: 'Chụp một bộ ảnh đôi', category: 'experience' },
  { title: 'Học nấu một món mới', category: 'food' },
  { title: 'Cắm trại một đêm', category: 'travel' },
  { title: 'Xem pháo hoa đêm giao thừa', category: 'experience' },
  { title: 'Trồng một chậu cây chung', category: 'home' },
  { title: 'Đi biển ngắm hoàng hôn', category: 'travel' },
  { title: 'Ăn hết một con phố ẩm thực', category: 'food' },
  { title: 'Viết thư tay cho nhau', category: 'other' },
  { title: 'Xếp xong một bộ puzzle 1000 mảnh', category: 'home' },
]
