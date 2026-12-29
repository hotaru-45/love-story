import { warmLoveStoryPage } from './loveStoryApi'

export const loadHome = () => import('../pages/Home')

// Tải song song mã trang chủ và dữ liệu, thay vì chờ xong mã mới hỏi dữ liệu.
export function preloadHome() {
  loadHome().catch(() => {})
  warmLoveStoryPage()
}
