import Art from './Art'

// Trạng thái rỗng thống nhất: hình minh hoạ (hoặc icon), tiêu đề, mô tả và một hành động gợi ý.
export default function EmptyState({ art, icon: Icon, title, description, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center gap-3 rounded-[2rem] border border-dashed border-white/10 px-6 py-12 text-center ${className}`}>
      {art && <Art name={art} className="h-20 w-20" />}
      {!art && Icon && (
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/10 text-rose-300">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
      )}
      {title && <p className="font-display text-2xl text-blush text-balance">{title}</p>}
      {description && <p className="max-w-md text-sm leading-relaxed text-mist text-pretty">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
