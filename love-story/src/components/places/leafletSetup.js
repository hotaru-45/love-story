// Dùng chung cho bản đồ (chỉ nạp trong chunk lazy của section bản đồ / ô chọn nơi).
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export { L }

// Tile chuẩn OpenStreetMap (miễn phí, không cần key; CARTO đã đòi API key).
// Làm tối bằng CSS filter trên lớp tile (.places-map .leaflet-tile-pane) cho hợp nền tối.
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

export const DEFAULT_CENTER = [10.78, 106.7] // Sài Gòn
export const DEFAULT_ZOOM = 10

const HEART_SVG =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 21s-6.7-4.35-9.33-8.04C.6 10.06 1.6 6.1 5.05 5.2 7.2 4.64 9.06 5.6 12 8.4c2.94-2.8 4.8-3.76 6.95-3.2 3.45.9 4.45 4.86 2.38 7.76C18.7 16.65 12 21 12 21z"/></svg>'

// Ghim tròn rose có trái tim (36px), có viền để nổi trên nền tối.
export function heartIcon() {
  return L.divIcon({
    className: 'place-pin',
    html: `<span class="place-pin__dot">${HEART_SVG}</span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -20],
  })
}

export function addTiles(map) {
  L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 }).addTo(map)
}
