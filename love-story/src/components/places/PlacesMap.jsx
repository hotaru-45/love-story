import { useEffect, useMemo, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import { usePreferences } from '../../hooks/preferencesContext'
import { useLoveStoryData } from '../../hooks/loveStoryDataContext'
import { useUnlockSystem } from '../../hooks/unlockContext'
import SectionHeading from '../ui/SectionHeading'
import EmptyState from '../ui/EmptyState'

// Popup dựng bằng DOM (không innerHTML nội dung người dùng).
function popupNode(place, onOpen) {
  const box = document.createElement('div')
  box.className = 'flex flex-col gap-1'
  const name = document.createElement('p')
  name.className = 'font-display text-lg leading-tight'
  name.textContent = place.placeName || place.title
  const meta = document.createElement('p')
  meta.className = 'text-xs text-mist'
  meta.textContent = [place.date, place.placeName ? place.title : ''].filter(Boolean).join(' · ')
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'mt-2 self-start rounded-full bg-rose-600 px-3 py-1.5 text-sm font-medium text-white'
  btn.textContent = 'Mở chương'
  btn.addEventListener('click', () => onOpen(place.id))
  box.append(name, meta, btn)
  return box
}

// Section bản đồ: Leaflet chỉ được tải khi section sắp vào màn hình.
export default function PlacesMap({ onOpenStory }) {
  const { stories } = useLoveStoryData()
  const { isUnlocked } = useUnlockSystem()
  const { reducedMotion: reduceMotion } = usePreferences()
  const sectionRef = useRef(null)
  const mapEl = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef(new Map())
  const onOpenRef = useRef(onOpenStory)
  const [near, setNear] = useState(false)
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    onOpenRef.current = onOpenStory
  }, [onOpenStory])

  const places = useMemo(
    () =>
      stories.filter(
        (s) => Number.isFinite(s.lat) && Number.isFinite(s.lng) && (!s.locked || isUnlocked(s.id)),
      ),
    [stories, isUnlocked],
  )

  useEffect(() => {
    const el = sectionRef.current
    if (!el || near) return
    if (!('IntersectionObserver' in window)) {
      const t = setTimeout(() => setNear(true), 0)
      return () => clearTimeout(t)
    }
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), {
      rootMargin: '400px',
    })
    io.observe(el)
    return () => io.disconnect()
  }, [near])

  // Dựng bản đồ + ghim mỗi khi danh sách nơi đổi.
  useEffect(() => {
    if (!near || !places.length || !mapEl.current) return
    let cancelled = false
    import('./leafletSetup')
      .then(({ L, addTiles, heartIcon }) => {
        if (cancelled || !mapEl.current) return
        if (!mapRef.current) {
          mapRef.current = L.map(mapEl.current, { scrollWheelZoom: false, zoomControl: true, attributionControl: true })
          addTiles(mapRef.current)
        }
        const map = mapRef.current
        markersRef.current.forEach((m) => m.remove())
        markersRef.current.clear()
        const icon = heartIcon()
        for (const p of places) {
          const marker = L.marker([p.lat, p.lng], { icon, title: p.placeName || p.title, keyboard: true })
            .bindPopup(popupNode(p, (id) => onOpenRef.current?.(id)))
            .addTo(map)
          markersRef.current.set(p.id, marker)
        }
        if (places.length === 1) map.setView([places[0].lat, places[0].lng], 12)
        else map.fitBounds(L.latLngBounds(places.map((p) => [p.lat, p.lng])), { padding: [40, 40], maxZoom: 13 })
      })
      .catch(() => !cancelled && setLoadError('Không tải được bản đồ, kiểm tra mạng rồi tải lại trang nhé.'))
    return () => {
      cancelled = true
    }
  }, [near, places])

  useEffect(
    () => () => {
      mapRef.current?.remove()
      mapRef.current = null
    },
    [],
  )

  function focusPlace(p) {
    const map = mapRef.current
    const marker = markersRef.current.get(p.id)
    if (!map || !marker) return
    if (reduceMotion) map.setView([p.lat, p.lng], 14)
    else map.flyTo([p.lat, p.lng], 14, { duration: 0.8 })
    marker.openPopup()
  }

  return (
    <section ref={sectionRef} id="places" aria-labelledby="places-title" className="relative px-6 py-24 sm:py-32">
      <div className="mx-auto flex max-w-5xl flex-col gap-10">
        <SectionHeading
          art="map"
          eyebrow="Phần II · Nơi chốn"
          title={<span id="places-title">Những nơi mình đã đi</span>}
          description="Mỗi trái tim là một nơi có chuyện của hai đứa. Chạm vào để mở lại chương đó."
        />

        {places.length === 0 ? (
          <EmptyState
            art="compass"
            title="Chưa có nơi nào được ghim"
            description="Mở một chương, kéo xuống mục Nơi chốn và chạm lên bản đồ để ghim nơi hai người đã đến."
          />
        ) : (
          <>
            <div className="places-map surface relative h-[22rem] overflow-hidden rounded-[2rem] md:h-[28rem]">
              <div ref={mapEl} className="h-full w-full" role="region" aria-label="Bản đồ những nơi đã đi" />
              {!near && <div className="absolute inset-0 animate-pulse bg-white/[0.03]" aria-hidden="true" />}
            </div>
            {loadError && <p role="alert" className="text-sm text-alert">{loadError}</p>}
            <ul className="flex flex-wrap gap-2" aria-label="Danh sách nơi đã đi">
              {places.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => focusPlace(p)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm text-blush transition-colors hover:bg-white/10"
                  >
                    <MapPin className="h-4 w-4 text-rose-300" aria-hidden="true" />
                    {p.placeName || p.title}
                    {p.date && <span className="text-dusk">· {p.date}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
