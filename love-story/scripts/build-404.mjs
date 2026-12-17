// Build bản "chỉ hiện trang 404" (tạm ẩn web). Trả lại web: npm run deploy.
import { build } from 'vite'

process.env.VITE_ONLY_404 = '1'
await build()
