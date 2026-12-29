import { Suspense, useState } from 'react'

// Chỉ tải và dựng form chỉnh sửa (kéo theo Form/DatePicker/Upload nặng của antd)
// từ lần mở đầu tiên. Sau đó giữ lại để hiệu ứng đóng của Modal vẫn chạy.
export default function LazyMount({ when, children }) {
  const [mounted, setMounted] = useState(when)
  if (when && !mounted) setMounted(true)
  return mounted ? <Suspense fallback={null}>{children}</Suspense> : null
}
