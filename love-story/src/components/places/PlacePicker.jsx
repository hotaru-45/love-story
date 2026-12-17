import { useEffect, useRef, useState } from 'react'
import { MapPin, X } from 'lucide-react'

// Ô chọn nơi trong form chương (nền sáng của Modal antd).
// value = { placeName, lat, lng } (lat/lng null khi chưa ghim).
export default function PlacePicker({ value, onChange }) {
  const v = value || { placeName: '', lat: null, lng: null }
  const mapEl = useRef(null)
  const state = useRef({})
  const valueRef = useRef(v)
  const onChangeRef = useRef(onChange)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    valueRef.current = v
    onChangeRef.current = onChange
  })

  useEffect(() => {
    let cancelled = false
    import('./leafletSetup').then(({ L, addTiles, heartIcon, DEFAULT_CENTER, DEFAULT_ZOOM }) => {
      if (cancelled || !mapEl.current) return
      const start = valueRef.current
      const has = Number.isFinite(start.lat) && Number.isFinite(start.lng)
      const map = L.map(mapEl.current, { scrollWheelZoom: false }).setView(has ? [start.lat, start.lng] : DEFAULT_CENTER, has ? 13 : DEFAULT_ZOOM)
      addTiles(map)
      const icon = heartIcon()
      const place = (latlng) => {
        if (state.current.marker) state.current.marker.setLatLng(latlng)
        else {
          state.current.marker = L.marker(latlng, { icon, draggable: true }).addTo(map)
          state.current.marker.on('dragend', (e) => {
            const p = e.target.getLatLng()
            onChangeRef.current?.({ ...valueRef.current, lat: round(p.lat), lng: round(p.lng) })
          })
        }
      }
      if (has) place([start.lat, start.lng])
      map.on('click', (e) => {
        place(e.latlng)
        onChangeRef.current?.({ ...valueRef.current, lat: round(e.latlng.lat), lng: round(e.latlng.lng) })
      })
      state.current = { ...state.current, map, place }
      setReady(true)
    })
    return () => {
      cancelled = true
      state.current.map?.remove()
      state.current = {}
    }
  }, [])

  function clearPin() {
    state.current.marker?.remove()
    state.current.marker = null
    onChange?.({ placeName: '', lat: null, lng: null })
  }

  const pinned = Number.isFinite(v.lat) && Number.isFinite(v.lng)

  return (
    <div className="flex flex-col gap-2">
      <input
        type="text"
        value={v.placeName}
        maxLength={80}
        onChange={(e) => onChange?.({ ...v, placeName: e.target.value })}
        placeholder="Tên nơi, ví dụ: Bãi Sau, Vũng Tàu"
        aria-label="Tên nơi"
        className="h-10 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-rose-400"
      />
      <div className="places-map relative h-56 overflow-hidden rounded-2xl border border-gray-200">
        <div ref={mapEl} className="h-full w-full" role="region" aria-label="Chạm lên bản đồ để ghim nơi" />
        {!ready && <div className="absolute inset-0 animate-pulse bg-gray-100" aria-hidden="true" />}
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          {pinned ? `Đã ghim (${v.lat.toFixed(4)}, ${v.lng.toFixed(4)}) · kéo ghim để chỉnh` : 'Chạm lên bản đồ để ghim'}
        </span>
        {pinned && (
          <button type="button" onClick={clearPin} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-rose-600 hover:bg-rose-50">
            <X className="h-4 w-4" aria-hidden="true" /> Bỏ ghim
          </button>
        )}
      </div>
    </div>
  )
}

const round = (n) => Math.round(n * 1e6) / 1e6
