import { useCallback, useEffect, useRef, useState } from 'react'

// Tải một nguồn dữ liệu cho section không cần poll: tải lần đầu, tải lại khi
// quay lại tab, và cho phép cập nhật lạc quan qua setData.
export default function useResource(fetcher, { refetchOnVisible = true } = {}) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const fetcherRef = useRef(fetcher)
  const seqRef = useRef(0)

  useEffect(() => {
    fetcherRef.current = fetcher
  }, [fetcher])

  const reload = useCallback(async () => {
    const seq = ++seqRef.current
    setLoading(true)
    try {
      const value = await fetcherRef.current()
      if (seq !== seqRef.current) return
      setData(value)
      setError(null)
    } catch (err) {
      if (seq !== seqRef.current) return
      setError(err?.message || 'Không tải được dữ liệu')
    } finally {
      if (seq === seqRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Gọi lần đầu qua timer để không setState đồng bộ trong effect.
    const first = setTimeout(reload, 0)
    const onVisible = () => refetchOnVisible && document.visibilityState === 'visible' && reload()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(first)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [reload, refetchOnVisible])

  return { data, error, loading, reload, setData }
}
