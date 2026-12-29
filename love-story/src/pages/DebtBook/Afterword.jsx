import { motion } from 'framer-motion'
import { PHOTOS } from './photos'

// Phần VI: khoảnh khắc duy nhất trang tối lại, như đèn tắt sau một buổi tiệc không có.
// Lớp phủ đậm giữ chữ sáng ≥ 5:1 kể cả trên vùng cửa sổ sáng nhất của ảnh.
export default function Afterword({ total, replies, signature }) {
  return (
    <section aria-labelledby="afterword-title" className="relative z-10 isolate overflow-hidden">
      <img
        src={PHOTOS.gownShadow.src}
        width={PHOTOS.gownShadow.width}
        height={PHOTOS.gownShadow.height}
        alt=""
        loading="lazy"
        decoding="async"
        className="debt-photo--mono absolute inset-0 -z-10 h-full w-full object-cover object-[60%_35%]"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(245,239,228,1)_0%,rgba(30,22,16,0.74)_22%,rgba(30,22,16,0.78)_100%)]" />

      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ duration: 2 }}
        className="mx-auto max-w-2xl px-6 pb-32 pt-48 text-center sm:pb-40 sm:pt-64"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-vellum/80">Phần VI · Kiếp sau</p>
        <h2 id="afterword-title" className="mt-6 text-balance font-display text-4xl text-vellum sm:text-5xl">
          Tổng cộng <span className="italic">{total}</span> món nợ.
        </h2>
        <p className="mt-3 font-display text-2xl italic text-vellum/85 sm:text-3xl">Không món nào trả được.</p>
        {replies > 0 && (
          <p className="mx-auto mt-12 max-w-lg text-balance font-display text-xl leading-relaxed text-vellum/90">
            Em đã viết lại dưới {replies} món. Cuốn sổ này thành thứ cuối cùng hai đứa viết chung.
          </p>
        )}
        <p className="mx-auto mt-6 max-w-lg text-balance font-display text-xl leading-relaxed text-vellum/90">
          Không ai có lỗi cả. Chỉ là mình thương nhau, mà không đi được tới cuối.
        </p>
        <p className="mx-auto mt-6 max-w-lg text-balance font-display text-xl leading-relaxed text-vellum/90">
          Nếu có kiếp sau, anh xin được trả em cả vốn lẫn lời.
        </p>
        <p className="mx-auto mt-4 max-w-lg text-balance text-[15px] leading-relaxed text-vellum/80">
          Còn kiếp này, cảm ơn em đã cho anh một năm để biết thương một người là như thế nào.
        </p>
        {signature && <p className="mt-12 font-script text-5xl text-vellum/90">{signature}</p>}
      </motion.div>
    </section>
  )
}
