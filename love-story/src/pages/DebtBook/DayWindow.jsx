// Ô cửa sổ, cái bàn và hai chiếc cốc. Đồ vật đứng yên, chỉ trời ngoài cửa đổi theo cảnh.
// Chỉ để nhìn: mọi ý đều đã có trong chữ của OrdinaryDay.
const SKIES = [
  ['#f3d9b8', '#f8ecd6'],
  ['#c3d3d6', '#eee9d9'],
  ['#c9825c', '#efc593'],
  ['#232c40', '#46506a'],
  ['#cfccc4', '#e6e2d8'],
]

function Cup({ x, className }) {
  return (
    <g transform={`translate(${x} 318)`} className={className}>
      <path d="M0 0h44v26a14 14 0 0 1-14 14H14A14 14 0 0 1 0 26z" />
      <path d="M44 7h6a9 9 0 0 1 0 18h-6" fill="none" />
    </g>
  )
}

export default function DayWindow({ scene }) {
  return (
    <svg viewBox="0 0 400 400" className="day-window" data-scene={scene} aria-hidden="true">
      <defs>
        {SKIES.map(([from, to], i) => (
          <linearGradient key={from} id={`day-sky-${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        ))}
        <clipPath id="day-pane">
          <rect x="70" y="24" width="260" height="262" />
        </clipPath>
      </defs>

      <g clipPath="url(#day-pane)">
        {SKIES.map(([from], i) => (
          <rect
            key={from}
            x="70"
            y="24"
            width="260"
            height="262"
            fill={`url(#day-sky-${i})`}
            className="day-window__fade"
            style={{ opacity: scene === i ? 1 : 0 }}
          />
        ))}
        {/* mặt trời đi từ trái sang phải; tối thì thành trăng */}
        <circle cx="118" cy="190" r="20" fill="#fff6e2" className="day-window__fade" style={{ opacity: scene === 0 ? 0.95 : 0 }} />
        <circle cx="236" cy="72" r="18" fill="#fffaf0" className="day-window__fade" style={{ opacity: scene === 1 ? 0.95 : 0 }} />
        <circle cx="284" cy="206" r="26" fill="#f7dcae" className="day-window__fade" style={{ opacity: scene === 2 ? 0.95 : 0 }} />
        <circle cx="262" cy="84" r="14" fill="#efe5d2" className="day-window__fade" style={{ opacity: scene === 3 ? 0.95 : 0 }} />
        <path d="M70 252q60-34 128-12t132-14v60H70z" fill="#3e3025" opacity="0.2" />
      </g>

      {/* khung cửa */}
      <g fill="none" stroke="#6a5646" strokeWidth="7">
        <rect x="70" y="24" width="260" height="262" />
        <path d="M200 24v262M70 138h260" strokeWidth="5" />
      </g>
      <path d="M54 290h292" stroke="#6a5646" strokeWidth="9" />

      {/* bàn */}
      <path d="M24 361h352" stroke="#3e3025" strokeWidth="5" strokeLinecap="round" />

      <g fill="#fbf8f2" stroke="#3e3025" strokeWidth="3" strokeLinejoin="round">
        <Cup x={138} />
        <Cup x={222} className="day-window__fade day-window__her-cup" />
      </g>
      <g fill="none" stroke="#6a5646" strokeWidth="2" strokeDasharray="4 6">
        <Cup x={222} className="day-window__fade day-window__gone-cup" />
      </g>
    </svg>
  )
}
