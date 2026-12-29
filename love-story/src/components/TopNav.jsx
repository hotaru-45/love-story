import { useEffect, useState } from 'react'
import { motion, useScroll, useSpring, AnimatePresence } from 'framer-motion'
import { Dropdown } from 'antd'
import { ChevronDown, Heart, Lock, Menu, Palette, Settings, X } from 'lucide-react'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'
import { scrollToSection } from '../utils/scrollToSection'

const NAV_SECTIONS = [
  { id: 'check-in', label: 'Điểm danh' },
  { id: 'story-engine', label: 'Chuyện kể' },
  { id: 'timeline-map', label: 'Hành trình' },
  { id: 'gallery', label: 'Album' },
  { id: 'bucket', label: 'Ước mơ' },
  { id: 'chat-memory', label: 'Tin nhắn' },
  { id: 'notes', label: 'Note' },
  { id: 'capsules', label: 'Thư hẹn giờ' },
  { id: 'final-letter', label: 'Lá thư' },
]

// Desktop chỉ hiện ngần này mục, phần còn lại gom vào nút "Thêm" để nav không quá tải.
const DESKTOP_VISIBLE = 6

// Chỉ hiện link tới section thật sự có nội dung (vài section tự ẩn khi rỗng).
function useAvailableSections() {
  const { stories, chatMessages, finalLetter } = useLoveStoryData()
  const has = {
    'check-in': true,
    notes: true,
    capsules: true,
    'story-engine': true,
    'timeline-map': stories.length > 0,
    gallery: true,
    bucket: true,
    'chat-memory': chatMessages.length > 0,
    'final-letter': Boolean(finalLetter.title || finalLetter.paragraphs.length),
  }
  return NAV_SECTIONS.filter(({ id }) => has[id])
}

function useActiveSection(sections) {
  const [active, setActive] = useState(null)
  const idsKey = sections.map((s) => s.id).join(',')

  useEffect(() => {
    const ids = idsKey.split(',')
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting)
        if (visible.length) setActive(visible[0].target.id)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    // Các section được lazy-load nên có thể chưa có trong DOM ngay — quan sát
    // lại khi DOM thay đổi.
    const seen = new Set()
    const mo = new MutationObserver(() => observeAll())
    function observeAll() {
      ids.forEach((id) => {
        const el = document.getElementById(id)
        if (el && !seen.has(el)) {
          seen.add(el)
          observer.observe(el)
        }
      })
      if (seen.size === ids.length) mo.disconnect()
    }
    mo.observe(document.querySelector('main') || document.body, { childList: true, subtree: true })
    observeAll()
    return () => {
      observer.disconnect()
      mo.disconnect()
    }
  }, [idsKey])

  return active
}

export default function TopNav({ onOpenSettings, onOpenStudio, onRelock }) {
  const { coupleInfo } = useLoveStoryData()
  const { scrollY, scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 })
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const sections = useAvailableSections()
  const active = useActiveSection(sections)
  const primary = sections.slice(0, DESKTOP_VISIBLE)
  const overflow = sections.slice(DESKTOP_VISIBLE)
  const overflowActive = overflow.some((s) => s.id === active)

  useEffect(() => scrollY.on('change', (y) => setScrolled(y > 24)), [scrollY])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const initials = [coupleInfo.person1, coupleInfo.person2]
    .filter(Boolean)
    .map((n) => n.trim()[0])
    .join(' & ')

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled || menuOpen ? 'glass border-x-0 border-t-0' : 'border-b border-transparent'
      }`}
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <nav aria-label="Điều hướng chính" className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <a
          href="#top"
          onClick={(e) => scrollToSection(e, 'top')}
          className="mr-auto flex min-h-11 items-center gap-2 rounded-full pr-2 text-blush"
          aria-label="Về đầu trang"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-500/15 text-rose-300">
            <Heart className="h-4 w-4" fill="currentColor" aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-medium tracking-wide">{initials || 'Love Story'}</span>
        </a>

        <ul className="hidden items-center gap-0.5 lg:flex">
          {primary.map(({ id, label }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                onClick={(e) => scrollToSection(e, id)}
                aria-current={active === id ? 'true' : undefined}
                className={`relative inline-flex min-h-11 items-center rounded-full px-3 text-sm transition-colors ${
                  active === id ? 'text-blush' : 'text-mist hover:text-blush'
                }`}
              >
                {label}
                {active === id && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-x-3 -bottom-0.5 h-px bg-gradient-to-r from-transparent via-rose-400 to-transparent"
                  />
                )}
              </a>
            </li>
          ))}
          {overflow.length > 0 && (
            <li>
              <Dropdown
                trigger={['click']}
                placement="bottomRight"
                menu={{
                  selectedKeys: overflowActive ? [active] : [],
                  items: overflow.map(({ id, label }) => ({ key: id, label })),
                  onClick: ({ key, domEvent }) => scrollToSection(domEvent, key),
                }}
              >
                <button
                  type="button"
                  aria-label="Thêm mục"
                  className={`inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm transition-colors ${
                    overflowActive ? 'text-blush' : 'text-mist hover:text-blush'
                  }`}
                >
                  Thêm
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dropdown>
            </li>
          )}
        </ul>

        <div className="flex items-center sm:gap-1">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false)
              onOpenStudio()
            }}
            className="icon-btn text-mist"
            aria-label="Trang trí"
          >
            <Palette className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => {
              setMenuOpen(false)
              onOpenSettings()
            }}
            className="icon-btn text-mist" aria-label="Cài đặt">
            <Settings className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={onRelock} className="icon-btn text-mist" aria-label="Khoá trang và đăng xuất">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="icon-btn lg:hidden"
            aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.ul
            id="mobile-nav"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-1 px-4 pb-4 lg:hidden"
          >
            {sections.map(({ id, label }, i) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={(e) => {
                    setMenuOpen(false)
                    scrollToSection(e, id)
                  }}
                  className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 text-base transition-colors ${
                    active === id ? 'bg-white/8 text-blush' : 'text-mist hover:bg-white/5'
                  }`}
                >
                  <span className="font-display text-sm text-gold">{String(i + 1).padStart(2, '0')}</span>
                  {label}
                </a>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      <motion.div
        aria-hidden="true"
        style={{ scaleX: progress }}
        className="absolute inset-x-0 bottom-0 h-px origin-left bg-gradient-to-r from-rose-500 via-rose-300 to-gold"
      />
    </header>
  )
}
