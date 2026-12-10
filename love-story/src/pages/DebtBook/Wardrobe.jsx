import { motion } from 'framer-motion'
import { PHOTOS } from './photos'

const EASE = [0.22, 1, 0.36, 1]

const PIECES = [
  {
    photo: PHOTOS.suit,
    position: 'object-[50%_40%]',
    alt: 'Một bộ vest trắng cài hoa hồng, treo trên móc trước khung cửa gỗ',
    title: 'Bộ vest anh chưa từng mặc',
    text: 'Anh từng nghĩ mình sẽ đứng chờ em ở cuối lối đi, tay run đến mức cài mãi không xong một chiếc cúc áo.',
  },
  {
    photo: PHOTOS.gownLace,
    position: 'object-[50%_30%]',
    alt: 'Một chiếc váy cưới ren trắng treo trên cánh cửa gỗ chớp',
    title: 'Chiếc váy em chưa từng thử',
    text: 'Anh đã tưởng tượng em xoay một vòng trước gương rồi hỏi anh có đẹp không. Anh sẽ bảo "cũng thường thôi", chỉ để được thấy em giận rồi cười.',
  },
]

// Phần II: hai bộ đồ cưới bằng ảnh thật, bố cục so le kiểu tạp chí.
export default function Wardrobe() {
  return (
    <section aria-labelledby="wardrobe-title" className="relative z-10 px-6 py-24 sm:py-32">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-dust">Phần II</p>
        <h2 id="wardrobe-title" className="mt-4 text-balance font-display text-4xl italic text-faded sm:text-5xl">
          Hai bộ đồ không ai mặc
        </h2>
      </div>

      <div className="mx-auto mt-16 grid max-w-5xl gap-14 md:grid-cols-2 md:gap-12">
        {PIECES.map((p, i) => (
          <motion.figure
            key={p.title}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 1.1, ease: EASE, delay: i * 0.15 }}
            className={i === 1 ? 'md:mt-28' : ''}
          >
            <div className="bg-[#fbf8f2] p-3 shadow-[0_1px_2px_rgba(62,48,37,0.1),0_26px_50px_-30px_rgba(62,48,37,0.55)]">
              <img
                src={p.photo.src}
                width={p.photo.width}
                height={p.photo.height}
                alt={p.alt}
                loading="lazy"
                decoding="async"
                className={`debt-photo aspect-[4/5] w-full object-cover ${p.position}`}
              />
            </div>
            <figcaption className="mt-6 px-1">
              <p className="font-display text-2xl italic text-faded">{p.title}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-dust">{p.text}</p>
            </figcaption>
          </motion.figure>
        ))}
      </div>

      <motion.blockquote
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 1.6 }}
        className="mx-auto mt-24 max-w-2xl text-center"
      >
        <span aria-hidden="true" className="block font-display text-6xl leading-none text-foil">
          “
        </span>
        <p className="mt-2 font-display text-2xl italic leading-relaxed text-faded sm:text-3xl">
          Có những bộ đồ được may ra chỉ để treo đó, như một lời hứa không ai đến nhận.
        </p>
      </motion.blockquote>
    </section>
  )
}
