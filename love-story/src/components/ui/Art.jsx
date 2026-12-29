// Hình minh hoạ 3D: Fluent Emoji của Microsoft, giấy phép MIT
// (src/assets/art/LICENSE.txt). Để sẵn trong web, không gọi link ngoài.
const files = import.meta.glob('../../assets/art/*.webp', { eager: true, query: '?url', import: 'default' })
const ART = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop().replace('.webp', ''), url]))

// Chỉ để trang trí (alt rỗng), luôn đi kèm chữ. `halo`: quầng sáng theo bộ màu,
// `still`: đứng yên, dùng cho hình nhỏ trong nút.
export default function Art({ name, halo = false, still = false, className = '' }) {
  return (
    <span aria-hidden="true" className={`relative inline-block shrink-0 ${className}`}>
      {halo && (
        <span className="absolute -inset-1/2 bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-rose-500)_30%,transparent),transparent)]" />
      )}
      <img
        src={ART[name]}
        alt=""
        width="160"
        height="160"
        loading="lazy"
        decoding="async"
        draggable="false"
        className={`relative h-full w-full object-contain ${still ? '' : 'animate-bob'}`}
      />
    </span>
  )
}
