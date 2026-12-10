import { motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { DEBT_DAY_TEXT } from '../../utils/debtDay'
import { PHOTOS } from './photos'
import { RITUALS } from './ritualsData'

const EASE = [0.22, 1, 0.36, 1]

const PROLOGUE = ['Có những thứ anh đã hứa trong lòng,', 'nhưng không bao giờ trao được cho em.']

// Mở trang kiểu tạp chí: chữ một bên, ảnh chiếc váy bên cửa sổ một bên (spec §1c).
export default function Hero({ total }) {
  const stats = [
    { value: total, label: 'món nợ' },
    { value: 1, label: 'tấm thiệp chưa gửi' },
    { value: RITUALS.length, label: 'lễ chưa từng có' },
  ]

  return (
    <header className="relative z-10 mx-auto grid min-h-svh max-w-6xl items-center gap-12 px-6 pb-20 pt-24 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:pt-16">
      <div className="order-2 text-center lg:order-1 lg:text-left">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.4 }}
          className="text-[11px] font-semibold uppercase tracking-[0.4em] text-dust"
        >
          Sổ nợ · lập ngày {DEBT_DAY_TEXT}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.6, ease: EASE, delay: 0.2 }}
          className="mt-5 font-script text-7xl leading-none text-seal sm:text-8xl"
        >
          Anh nợ em
        </motion.h1>

        <div className="mt-8 space-y-1 text-balance font-display text-xl italic leading-snug text-faded sm:text-2xl lg:text-[1.7rem]">
          {PROLOGUE.map((line, i) => (
            <motion.p
              key={line}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.4, ease: EASE, delay: 0.9 + i * 0.9 }}
            >
              {line}
            </motion.p>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.4, delay: 2.6 }}
          className="mx-auto mt-6 max-w-md text-[15px] leading-relaxed text-dust lg:mx-0"
        >
          Một năm bên nhau, anh hiểu ra có những lời hứa chưa kịp nói thành lời mà đã thành nợ. Đây là cuốn sổ anh
          ghi lại từng món, để em biết anh chưa từng quên món nào.
        </motion.p>

        <motion.dl
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.4, delay: 3 }}
          className="mx-auto mt-10 grid max-w-md grid-cols-3 border-y border-dust/25 py-5 lg:mx-0"
        >
          {stats.map((s) => (
            <div key={s.label} className="px-2 text-center first:pl-0 lg:text-left">
              <dt className="sr-only">{s.label}</dt>
              <dd className="font-display text-4xl leading-none text-faded">{s.value}</dd>
              <dd aria-hidden="true" className="mt-2 text-[12px] leading-snug text-dust">{s.label}</dd>
            </div>
          ))}
        </motion.dl>

        <motion.a
          href="#thiep"
          onClick={(e) => {
            e.preventDefault()
            document.getElementById('thiep')?.scrollIntoView({ behavior: 'smooth' })
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, delay: 3.4 }}
          className="mt-10 inline-flex min-h-11 items-center gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-dust transition-colors hover:text-faded"
        >
          Lật trang
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </motion.a>
      </div>

      <motion.figure
        initial={{ opacity: 0, y: 24, rotate: 0 }}
        animate={{ opacity: 1, y: 0, rotate: 1.5 }}
        transition={{ duration: 1.8, ease: EASE, delay: 0.3 }}
        className="relative order-1 mx-auto w-full max-w-sm lg:order-2 lg:max-w-md"
      >
        {/* bản in ảnh có viền trắng, dán băng keo giấy */}
        <span
          aria-hidden="true"
          className="absolute -top-3 left-1/2 z-10 h-7 w-28 -translate-x-1/2 -rotate-3 bg-[#e9dcc4]/85 shadow-sm"
        />
        <div className="bg-[#fbf8f2] p-3 pb-14 shadow-[0_1px_2px_rgba(62,48,37,0.1),0_30px_60px_-30px_rgba(62,48,37,0.55)] sm:p-4 sm:pb-16">
          <img
            src={PHOTOS.gownWindow.src}
            width={PHOTOS.gownWindow.width}
            height={PHOTOS.gownWindow.height}
            alt="Một chiếc váy cưới trắng treo trên móc gỗ, bên khung cửa sổ đầy nắng"
            fetchPriority="high"
            className="debt-photo aspect-[4/5] w-full object-cover object-top"
          />
          <figcaption className="absolute inset-x-4 bottom-4 text-center font-script text-2xl text-dust sm:bottom-5">
            chiếc váy vẫn chờ bên cửa sổ
          </figcaption>
        </div>
      </motion.figure>
    </header>
  )
}
