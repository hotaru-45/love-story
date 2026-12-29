import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { usePreferences } from '../hooks/preferencesContext'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'
import Ambience from '../components/Ambience'
import TopNav from '../components/TopNav'
import HomeIntro from '../components/HomeIntro'
import DebtDayDoor from '../components/DebtDayDoor'
import UnlockSystem from '../components/UnlockSystem'
import ScrollDepthUnlocker from '../components/ScrollDepthUnlocker'
import MusicToggle from '../components/MusicToggle'
import MonthlyLoveLetter from '../components/MonthlyLoveLetter'
import Footer from '../components/Footer'
import SettingsPanel from '../components/SettingsPanel'
import InstallPrompt from '../components/pwa/InstallPrompt'

const StoryEngine = lazy(() => import('../components/StoryEngine'))
const TimelineMap = lazy(() => import('../components/TimelineMap'))
const PlacesMap = lazy(() => import('../components/places/PlacesMap'))
const MemoryGallery = lazy(() => import('../components/MemoryGallery'))
const ChatReplay = lazy(() => import('../components/ChatReplay'))
const FinalLetter = lazy(() => import('../components/FinalLetter'))
const DailyCheckIn = lazy(() => import('../components/DailyCheckIn'))
const SharedNotes = lazy(() => import('../components/SharedNotes'))
const StoryViewer = lazy(() => import('../components/StoryViewer'))
const MemoryAssistant = lazy(() => import('../components/MemoryAssistant'))
const TodayStrip = lazy(() => import('../components/today/TodayStrip'))
const TimeCapsules = lazy(() => import('../components/capsules/TimeCapsules'))
const ThemeStudio = lazy(() => import('../components/ThemeStudio'))
const BucketList = lazy(() => import('../components/bucket/BucketList'))

// Giữ chỗ đúng chiều cao gần đúng để tránh layout shift khi chunk tải xong.
function SectionSkeleton() {
  return (
    <div className="mx-auto my-24 w-full max-w-5xl px-6" aria-hidden="true">
      <div className="mx-auto h-4 w-24 animate-pulse rounded-full bg-white/5" />
      <div className="mx-auto mt-4 h-10 w-72 animate-pulse rounded-full bg-white/5" />
      <div className="mt-12 h-72 w-full animate-pulse rounded-[2rem] bg-white/[0.04]" />
    </div>
  )
}

// Link từ mail / thông báo dạng #/home#capsules → cuộn tới section đó khi nó
// đã render (các section được lazy-load nên thử lại trong vài giây).
function useScrollToHashSection() {
  const { hash } = useLocation()
  useEffect(() => {
    const id = decodeURIComponent(hash.replace(/^#/, ''))
    if (!id) return
    let tries = 0
    let timer
    const attempt = () => {
      const el = document.getElementById(id)
      if (el) el.scrollIntoView({ block: 'start' })
      else if (++tries < 40) timer = setTimeout(attempt, 150)
    }
    timer = setTimeout(attempt, 300)
    return () => clearTimeout(timer)
  }, [hash])
}

export default function Experience({ onRelock }) {
  useScrollToHashSection()
  const { stories } = useLoveStoryData()
  const [storyIndex, setStoryIndex] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [studioOpen, setStudioOpen] = useState(false)
  const closeStudio = useCallback(() => setStudioOpen(false), [])
  const openStudio = () => {
    setSettingsOpen(false)
    setStudioOpen(true)
  }
  const { lite, backdrop } = usePreferences()
  const openStoryById = (id) => {
    const i = stories.findIndex((s) => s.id === id)
    if (i !== -1) setStoryIndex(i)
  }

  return (
    <div className={`relative min-h-svh overflow-x-clip bg-night text-blush ${lite ? 'lite-mode' : ''}`}>
      <div aria-hidden="true" className="backdrop" data-kind={backdrop} />
      <Ambience />
      <TopNav onOpenSettings={() => setSettingsOpen(true)} onOpenStudio={openStudio} onRelock={onRelock} />

      <main className="relative z-10">
        <HomeIntro />
        <DebtDayDoor />
        <Suspense fallback={null}>
          <TodayStrip onOpenStory={openStoryById} />
        </Suspense>
        <Suspense fallback={<SectionSkeleton />}>
          <DailyCheckIn />
        </Suspense>
        <Suspense fallback={<SectionSkeleton />}>
          <StoryEngine onOpen={setStoryIndex} />
        </Suspense>
        <Suspense fallback={<SectionSkeleton />}>
          <TimelineMap onOpen={setStoryIndex} />
        </Suspense>
        <Suspense fallback={<SectionSkeleton />}>
          <PlacesMap onOpenStory={openStoryById} />
        </Suspense>
        <div className="px-6">
          <UnlockSystem />
        </div>
        <Suspense fallback={<SectionSkeleton />}>
          <MemoryGallery />
        </Suspense>
        <Suspense fallback={<SectionSkeleton />}>
          <BucketList onOpenStory={openStoryById} />
        </Suspense>
        <ScrollDepthUnlocker />
        <Suspense fallback={<SectionSkeleton />}>
          <ChatReplay onOpenStory={setStoryIndex} />
        </Suspense>
        <Suspense fallback={<SectionSkeleton />}>
          <SharedNotes />
        </Suspense>
        <Suspense fallback={<SectionSkeleton />}>
          <TimeCapsules />
        </Suspense>
        <Suspense fallback={<SectionSkeleton />}>
          <FinalLetter />
        </Suspense>
      </main>
      <Footer onOpenSettings={() => setSettingsOpen(true)} />

      {/* Cụm nút nổi góc phải dưới: thư tháng (nếu có) + nhạc */}
      <div
        className="fixed bottom-5 right-4 z-40 flex flex-col items-end gap-3 sm:right-6"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <MonthlyLoveLetter />
        <MusicToggle />
      </div>
      <InstallPrompt />
      <Suspense fallback={null}>
        <MemoryAssistant onOpenStory={setStoryIndex} />
      </Suspense>

      <AnimatePresence>
        {settingsOpen && (
          <SettingsPanel onClose={() => setSettingsOpen(false)} onOpenStudio={openStudio} onRelock={onRelock} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {studioOpen && (
          <Suspense fallback={null}>
            <ThemeStudio onClose={closeStudio} />
          </Suspense>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {storyIndex !== null && stories[storyIndex] && (
          <Suspense fallback={null}>
            <StoryViewer
              stories={stories}
              index={storyIndex}
              onClose={() => setStoryIndex(null)}
              onChangeIndex={setStoryIndex}
            />
          </Suspense>
        )}
      </AnimatePresence>
    </div>
  )
}
