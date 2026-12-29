import { motion } from 'framer-motion'
import Art from './Art'

// Tiêu đề section thống nhất: số thứ tự chương nhỏ (eyebrow) + tiêu đề serif +
// mô tả. Dùng chung cho mọi section để nhịp đọc đồng đều.
export default function SectionHeading({ art, eyebrow, title, description, align = 'center', children }) {
  const centered = align === 'center'
  return (
    <motion.header
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={`flex flex-col gap-3 ${centered ? 'mx-auto max-w-2xl items-center text-center' : 'max-w-2xl'}`}
    >
      {art && <Art name={art} halo className="mb-2 h-20 w-20 sm:h-24 sm:w-24" />}
      {eyebrow && (
        <p className="text-xs font-medium uppercase tracking-[0.32em] text-gold">{eyebrow}</p>
      )}
      <h2 className="font-display text-4xl font-medium leading-[1.1] text-blush text-balance sm:text-5xl">
        {title}
      </h2>
      {description && (
        <p className="max-w-xl text-[15px] leading-relaxed text-mist text-pretty">{description}</p>
      )}
      {children}
    </motion.header>
  )
}
