import { motion } from 'framer-motion'
import { RITUALS } from './ritualsData'

const EASE = [0.22, 1, 0.36, 1]

// Phần III: lịch trình một ngày cưới không có trên lịch.
export default function Rituals() {
  return (
    <section aria-labelledby="rituals-title" className="relative z-10 bg-soot/60 px-6 py-24 sm:py-32">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-dust">Phần III</p>
        <h2 id="rituals-title" className="mt-4 text-balance font-display text-4xl italic text-faded sm:text-5xl">
          Những lễ mình sẽ không có
        </h2>
        <p className="mt-4 text-balance text-[15px] text-dust">Lịch trình của một đám cưới không có trên lịch.</p>
      </div>

      <ol className="relative mx-auto mt-16 max-w-3xl">
        {/* đường chỉ dọc nối các lễ */}
        <span aria-hidden="true" className="absolute bottom-6 left-[1.1rem] top-6 w-px bg-dust/30 md:left-[9.5rem]" />
        {RITUALS.map((r, i) => (
          <motion.li
            key={r.name}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.9, ease: EASE }}
            className="relative grid grid-cols-[2.25rem_1fr] gap-x-5 pb-12 last:pb-0 md:grid-cols-[8rem_2.25rem_1fr]"
          >
            <p className="hidden pt-1.5 text-right font-display text-2xl italic text-faded md:block">{r.name}</p>
            <span
              aria-hidden="true"
              className="relative z-[1] mt-1 flex h-9 w-9 items-center justify-center rounded-full border border-dust/40 bg-ash font-display text-sm text-dust"
            >
              {String(i + 1).padStart(2, '0')}
            </span>
            <div>
              <p className="font-display text-2xl italic text-faded md:hidden">{r.name}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-dust md:mt-2">{r.text}</p>
              <p className="mt-3 inline-block -rotate-2 border border-seal/60 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.22em] text-seal">
                Chưa từng diễn ra
              </p>
            </div>
          </motion.li>
        ))}
      </ol>
    </section>
  )
}
