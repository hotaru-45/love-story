import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import { ArrowRight, BookOpen, Heart, Lock, RotateCcw } from 'lucide-react'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'
import { usePreferences } from '../hooks/preferencesContext'
import { useUnlockSystem } from '../hooks/unlockContext'
import SectionHeading from './ui/SectionHeading'

const TYPING_MS = 650
const GAP_MS = 250
// Đánh dấu "đã phát xong": tin nhắn thêm sau đó hiện ngay, không phát lại từ đầu.
const ALL = Number.POSITIVE_INFINITY

function TypingIndicator({ isMe }) {
  return (
    <div
      className={`flex w-fit items-center gap-1 rounded-2xl px-4 py-3 ${isMe ? 'self-end bg-rose-500/30' : 'bg-white/8'}`}
      aria-label="Đang nhập"
    >
      {[0, 1, 2].map((dot) => (
        <span
          key={dot}
          className="h-1.5 w-1.5 rounded-full bg-mist"
          style={{ animation: `typing-dot 0.9s ease-in-out ${dot * 0.15}s infinite` }}
        />
      ))}
    </div>
  )
}

function ChatBody({ onOpenStory }) {
  const { chatMessages, stories, coupleInfo } = useLoveStoryData()
  const { reducedMotion } = usePreferences()
  const { isUnlocked } = useUnlockSystem()
  const [expandedId, setExpandedId] = useState(null)
  const [visibleCount, setVisibleCount] = useState(0)
  const [typing, setTyping] = useState(false)
  const [runId, setRunId] = useState(0)
  const containerRef = useRef(null)
  const messagesRef = useRef(chatMessages)
  const inView = useInView(containerRef, { once: true, margin: '-80px' })

  useEffect(() => {
    messagesRef.current = chatMessages
  }, [chatMessages])

  // Phát lại từng tin như đang chat thật. Đọc danh sách qua ref để thêm/xoá
  // tin trong lúc phát không làm khởi động lại từ đầu.
  useEffect(() => {
    if (!inView || reducedMotion) return
    let cancelled = false
    const timers = []

    function step(i) {
      if (cancelled) return
      if (i >= messagesRef.current.length) {
        setVisibleCount(ALL)
        return
      }
      setTyping(true)
      timers.push(
        setTimeout(() => {
          if (cancelled) return
          setTyping(false)
          setVisibleCount(i + 1)
          timers.push(setTimeout(() => step(i + 1), GAP_MS))
        }, TYPING_MS),
      )
    }
    timers.push(setTimeout(() => step(0), 0))

    return () => {
      cancelled = true
      timers.forEach(clearTimeout)
      setTyping(false)
    }
  }, [inView, runId, reducedMotion])

  // Giảm hiệu ứng: hiện hết tin nhắn luôn.
  const shownCount = reducedMotion ? ALL : visibleCount
  const finished = shownCount === ALL
  const nextIsMe = chatMessages[shownCount]?.sender === 'me'

  function replay() {
    setExpandedId(null)
    setVisibleCount(0)
    setRunId((r) => r + 1)
  }

  return (
    <div className="mx-auto mt-14 w-full max-w-md">
      <div className="surface overflow-hidden rounded-[2.25rem]">
        <div className="flex items-center gap-3 border-b border-white/8 px-5 py-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-rose-400 to-gold text-night">
            <Heart className="h-4 w-4" fill="currentColor" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-blush">
              {coupleInfo.person1} &amp; {coupleInfo.person2}
            </p>
            <p className="text-xs text-dusk">{typing ? 'đang nhập…' : 'kỷ niệm'}</p>
          </div>
          {finished && !reducedMotion && (
            <button type="button" onClick={replay} aria-label="Phát lại đoạn chat" className="icon-btn ml-auto text-mist">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div ref={containerRef} className="flex min-h-[22rem] flex-col gap-2 p-4 sm:p-5" aria-live="polite">
          {chatMessages.slice(0, shownCount).map((msg) => {
            const isMe = msg.sender === 'me'
            const story = stories.find((s) => s.id === msg.storyId)
            const storyLocked = Boolean(story?.locked && !isUnlocked(story.id))
            const expanded = expandedId === msg.id

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.25 }}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <button
                  type="button"
                  onClick={() => story && setExpandedId(expanded ? null : msg.id)}
                  disabled={!story}
                  aria-expanded={story ? expanded : undefined}
                  className={`max-w-[80%] px-4 py-2.5 text-left text-[15px] leading-snug transition-[filter] enabled:cursor-pointer enabled:hover:brightness-110 disabled:cursor-default ${
                    isMe
                      ? 'rounded-2xl rounded-br-md bg-gradient-to-br from-rose-500 to-rose-600 text-white'
                      : 'rounded-2xl rounded-bl-md bg-white/8 text-blush'
                  }`}
                >
                  {msg.text}
                  {story && <BookOpen className="ml-1.5 inline h-3.5 w-3.5 opacity-60" aria-label="có câu chuyện" />}
                </button>
                {msg.time && <span className="mt-1 px-1 text-[11px] text-dusk">{msg.time}</span>}

                <AnimatePresence initial={false}>
                  {expanded && story && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                      className="w-full max-w-[85%] overflow-hidden"
                    >
                      <div className="mt-2 rounded-2xl border border-white/10 bg-night/50 p-4">
                        {storyLocked ? (
                          <p className="flex items-center gap-2 text-sm text-mist">
                            <Lock className="h-4 w-4 text-gold" aria-hidden="true" />
                            Tin nhắn này thuộc về một chương bí mật chưa mở.
                          </p>
                        ) : (
                          <>
                            <p className="font-display text-lg leading-tight text-blush">{story.title}</p>
                            <p className="mt-1 line-clamp-2 text-sm text-mist">{story.content}</p>
                            <button
                              type="button"
                              onClick={() => onOpenStory(stories.findIndex((s) => s.id === story.id))}
                              className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-rose-300 hover:text-rose-200"
                            >
                              Xem câu chuyện đầy đủ
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}

          {typing && <TypingIndicator isMe={nextIsMe} />}
        </div>
      </div>
    </div>
  )
}

export default function ChatReplay({ onOpenStory }) {
  const { chatMessages } = useLoveStoryData()

  // Tách ChatBody ra để ref + useInView gắn ngay khi section thật sự mount
  // (kể cả khi danh sách đi từ rỗng → có tin nhắn).
  if (!chatMessages.length) return null

  return (
    <section id="chat-memory" className="px-6 py-24 sm:py-32">
      <SectionHeading
        art="chat"
        eyebrow="Phần IV · Tin nhắn"
        title="Những dòng tin còn giữ"
        description="Chạm vào một tin nhắn để xem nó thuộc về câu chuyện nào."
      />
      <ChatBody onOpenStory={onOpenStory} />
    </section>
  )
}
