import { motion } from 'framer-motion'
import { Lock, Sparkles } from 'lucide-react'
import { getMood } from '../data/moodMeta'
import { useUnlockSystem } from '../hooks/unlockContext'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'
import SectionHeading from './ui/SectionHeading'

const EASE = [0.22, 1, 0.36, 1]

// Mobile: trục dọc bên trái, thẻ bên phải. Desktop: trục giữa, thẻ so le hai bên.
function MapNode({ story, index, onOpen }) {
  const theme = getMood(story.mood)
  const { isUnlocked } = useUnlockSystem()
  const locked = story.locked && !isUnlocked(story.id)
  const right = index % 2 === 0

  return (
    <motion.li
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, ease: EASE }}
      className="relative grid grid-cols-[3rem_1fr] items-center gap-4 md:grid-cols-[1fr_3.5rem_1fr] md:gap-6"
    >
      <div className={`hidden md:block ${right ? '' : 'md:order-3'}`} />

      <span
        className={`relative z-10 flex h-12 w-12 items-center justify-center justify-self-center rounded-full border md:order-2 md:h-14 md:w-14 ${
          locked
            ? 'border-white/10 bg-plum-900 text-dusk'
            : 'border-rose-300/30 bg-plum-800 text-rose-200 shadow-[0_0_0_6px_var(--color-night)]'
        }`}
        aria-hidden="true"
      >
        {locked ? <Lock className="h-5 w-5" /> : <theme.Icon className="h-5 w-5" />}
      </span>

      <button
        type="button"
        onClick={() => !locked && onOpen(index)}
        disabled={locked}
        aria-label={locked ? `Chương ${index + 1} đang bị khoá` : `Mở chương ${index + 1}: ${story.title}`}
        className={`surface group w-full rounded-2xl p-5 text-left transition-[transform,border-color] duration-300 ease-out enabled:hover:-translate-y-0.5 enabled:hover:border-rose-300/30 disabled:cursor-not-allowed ${
          right ? 'md:order-3' : 'md:order-1 md:text-right'
        }`}
      >
        {locked ? (
          <p className="text-sm text-mist">Một mốc bí mật vẫn đang chờ được mở.</p>
        ) : (
          <>
            <p className="text-xs uppercase tracking-[0.22em] text-gold">{story.date}</p>
            <p className="mt-1.5 font-display text-xl leading-snug text-blush transition-colors group-hover:text-rose-200">
              {story.title}
            </p>
          </>
        )}
      </button>
    </motion.li>
  )
}

function HiddenHeartNode() {
  const { stories, lockedChapterId } = useLoveStoryData()
  const { unlock, isUnlocked } = useUnlockSystem()
  const target = stories.find((s) => s.id === lockedChapterId)
  if (!target || isUnlocked(lockedChapterId)) return null

  // Cố ý mờ — là "easter egg" để người xem tự phát hiện.
  return (
    <li className="grid grid-cols-[3rem_1fr] md:grid-cols-[1fr_3.5rem_1fr]">
      <button
        type="button"
        onClick={() => unlock(lockedChapterId, target.title)}
        aria-label="Một điều bí mật"
        className="icon-btn justify-self-center text-gold opacity-25 transition-opacity hover:opacity-90 focus-visible:opacity-90 md:col-start-2"
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
      </button>
    </li>
  )
}

export default function TimelineMap({ onOpen }) {
  const { stories } = useLoveStoryData()
  if (!stories.length) return null

  return (
    <section id="timeline-map" className="relative px-6 py-24 sm:py-32">
      <SectionHeading
        art="compass"
        eyebrow="Phần II · Hành trình"
        title="Những cột mốc trên đường"
        description="Mỗi điểm là một ngày đáng nhớ. Có một thứ được giấu ở cuối con đường — để ý kỹ nhé."
      />

      <div className="relative mx-auto mt-16 max-w-4xl">
        <div
          aria-hidden="true"
          className="absolute bottom-6 left-6 top-6 w-px bg-gradient-to-b from-rose-400/0 via-rose-400/40 to-gold/0 md:left-1/2 md:-translate-x-1/2"
        />
        <ol className="flex flex-col gap-6 md:gap-4">
          {stories.map((story, idx) => (
            <MapNode key={story.id} story={story} index={idx} onOpen={onOpen} />
          ))}
          <HiddenHeartNode />
        </ol>
      </div>
    </section>
  )
}
