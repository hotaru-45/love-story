import { useState } from 'react'
import { motion } from 'framer-motion'
import DayWindow from './DayWindow'
import { DAY_SCENES } from './ordinaryDayData'

// Phần V: một ngày bình thường không bao giờ tới. Ô cửa sổ dính lại khi cuộn, chữ đi qua;
// cảnh nào vào giữa màn hình thì trời ngoài cửa đổi theo cảnh đó.
export default function OrdinaryDay() {
  const [scene, setScene] = useState(0)

  return (
    <section aria-labelledby="day-title" className="relative z-10 px-6 pt-24 sm:pt-32">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-dust">Phần V</p>
        <h2 id="day-title" className="mt-4 text-balance font-display text-4xl italic text-faded sm:text-5xl">
          Một ngày bình thường
        </h2>
        <p className="mt-4 text-balance text-[15px] text-dust">Không phải ngày cưới. Chỉ là một ngày nào đó sau này.</p>
      </div>

      <div className="mx-auto mt-10 max-w-5xl md:grid md:grid-cols-2 md:gap-16">
        <div className="day-stage">
          <DayWindow scene={scene} />
        </div>

        <ol>
          {DAY_SCENES.map((s, i) => (
            <motion.li
              key={s.time}
              onViewportEnter={() => setScene(i)}
              viewport={{ margin: '-60% 0px -39% 0px' }}
              className="day-scene"
            >
              <p className="text-[13px] font-semibold tracking-[0.08em] text-seal">{s.time}</p>
              <p className="mt-3 text-pretty font-display text-2xl leading-relaxed text-faded sm:text-[1.75rem]">{s.text}</p>
              {s.after && <p className="mt-6 text-pretty font-display text-xl italic leading-relaxed text-dust">{s.after}</p>}
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  )
}
