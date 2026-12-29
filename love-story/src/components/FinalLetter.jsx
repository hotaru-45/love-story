import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { MailOpen } from 'lucide-react'
import { useLoveStoryData } from '../hooks/loveStoryDataContext'
import Art from './ui/Art'

const EASE = [0.22, 1, 0.36, 1]

export default function FinalLetter() {
  const { finalLetter, finalBackground } = useLoveStoryData()
  const [opened, setOpened] = useState(false)

  if (!finalLetter.title && !finalLetter.paragraphs.length) return null

  return (
    <section id="final-letter" className="relative isolate overflow-hidden px-6 py-28 sm:py-36">
      <AnimatePresence>
        {opened && finalBackground && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.4 }}
            className="absolute inset-0 -z-10"
            aria-hidden="true"
          >
            <img src={finalBackground} alt="" className="h-full w-full object-cover opacity-40" />
            <div className="absolute inset-0 bg-gradient-to-b from-night via-night/60 to-night" />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mx-auto flex max-w-2xl flex-col items-center gap-5 text-center">
        <Art name="letter" halo className="h-20 w-20 sm:h-24 sm:w-24" />
        <p className="text-xs font-medium uppercase tracking-[0.32em] text-gold">Phần V · Lá thư</p>
      </div>

      <AnimatePresence mode="wait">
        {!opened ? (
          <motion.button
            key="envelope"
            type="button"
            onClick={() => setOpened(true)}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="group relative mx-auto mt-10 flex w-full max-w-md flex-col items-center gap-5 overflow-hidden rounded-[2rem] px-8 py-14 text-center"
          >
            {/* Phong bì: thân + nắp tam giác + sáp niêm phong */}
            <span className="paper absolute inset-0 rounded-[2rem]" aria-hidden="true" />
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1/2 origin-top bg-[#efe3d1] transition-transform duration-500 ease-out [clip-path:polygon(0_0,100%_0,50%_100%)] group-hover:[transform:rotateX(18deg)]"
            />
            <span className="relative mt-6 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-lg shadow-rose-900/40 transition-transform duration-300 group-hover:scale-105">
              <MailOpen className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="relative font-display text-xl italic leading-snug text-ink">
              {finalLetter.intro.map((line, i) => (
                <span key={i} className="block">
                  {line}
                </span>
              ))}
            </span>
            <span className="relative text-xs font-medium uppercase tracking-[0.24em] text-rose-700">
              Chạm để mở lá thư
            </span>
          </motion.button>
        ) : (
          <motion.article
            key="letter"
            initial={{ opacity: 0, y: 30, rotateX: 8 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ duration: 0.9, ease: EASE }}
            className="paper mx-auto mt-10 max-w-2xl rounded-[1.5rem] px-7 py-12 sm:px-14 sm:py-16"
          >
            <h2 className="text-center font-display text-4xl font-medium leading-tight text-ink sm:text-5xl">
              {finalLetter.title}
            </h2>
            <div className="mx-auto mt-6 h-px w-20 bg-gradient-to-r from-transparent via-rose-700/40 to-transparent" />
            <div className="mt-8 space-y-5 font-display text-xl leading-relaxed text-ink/90 sm:text-[1.35rem]">
              {finalLetter.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            {finalLetter.signature && (
              <p className="mt-10 text-right font-script text-4xl text-rose-700">{finalLetter.signature}</p>
            )}
          </motion.article>
        )}
      </AnimatePresence>

      {/* Lối vào trang ẩn "Anh nợ em": cố ý rất mờ, chỉ hiện khi lá thư đã mở */}
      {opened && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.5, duration: 2 }}
          className="mt-16 text-center"
        >
          <Link
            to="/no"
            className="inline-flex min-h-11 items-center px-3 font-display text-lg italic text-dusk/70 transition-colors duration-500 hover:text-mist"
          >
            Còn một điều anh chưa nói…
          </Link>
        </motion.div>
      )}
    </section>
  )
}
