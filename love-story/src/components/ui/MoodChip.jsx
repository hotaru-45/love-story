import { getMood } from '../../data/moodMeta'

export default function MoodChip({ mood }) {
  const theme = getMood(mood)
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${theme.tint}`}>
      <theme.Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {theme.label}
    </span>
  )
}
