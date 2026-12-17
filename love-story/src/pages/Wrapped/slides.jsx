import { Link } from 'react-router-dom'
import { CalendarHeart, Camera, Heart, Home, MapPin, MessageCircle, NotebookPen, RotateCcw, Sparkles, Target } from 'lucide-react'
import CountUp from './CountUp'
import { Big, Eyebrow, Line, MoodColumn, Tile } from './SlideParts'

const MONTHS = ['tháng Một', 'tháng Hai', 'tháng Ba', 'tháng Tư', 'tháng Năm', 'tháng Sáu', 'tháng Bảy', 'tháng Tám', 'tháng Chín', 'tháng Mười', 'tháng Mười Một', 'tháng Mười Hai']
const monthName = (ym) => {
  const [y, m] = String(ym).split('-').map(Number)
  if (!m) return ym
  const name = MONTHS[m - 1]
  return `${name[0].toUpperCase()}${name.slice(1)} năm ${y}`
}
const fmtDate = (key) => (key ? key.split('-').reverse().join('/') : '')

// Danh sách slide từ tổng kết; slide thiếu dữ liệu thì bỏ qua.
// render({ instant, onReplay }) trả nội dung slide.
export function buildSlides(w) {
  const male = w.male_name
  const female = w.female_name
  const slides = []

  slides.push({
    key: 'intro',
    render: () => (
      <>
        <Sparkles className="h-8 w-8 text-gold" aria-hidden="true" />
        <Eyebrow>Một năm của mình</Eyebrow>
        <h1 className="font-display text-5xl leading-tight text-blush text-balance sm:text-6xl">
          {male} <span className="font-script text-rose-300">&amp;</span> {female}
        </h1>
        <Line>Chạm để kể lại một năm, từng chút một.</Line>
      </>
    ),
  })

  if (w.days_together > 0) {
    slides.push({
      key: 'days',
      render: ({ instant }) => (
        <>
          <Eyebrow>Từ ngày {fmtDate(w.start_date)}</Eyebrow>
          <Big>
            <CountUp value={w.days_together} instant={instant} />
          </Big>
          <Line>ngày mình đã ở bên nhau. Mỗi ngày đều được tính.</Line>
        </>
      ),
    })
  }

  if (w.checkin_full_days > 0) {
    slides.push({
      key: 'checkin',
      render: ({ instant }) => (
        <>
          <CalendarHeart className="h-8 w-8 text-rose-300" aria-hidden="true" />
          <Eyebrow>Điểm danh</Eyebrow>
          <Big>
            <CountUp value={w.checkin_full_days} instant={instant} />
          </Big>
          <Line>
            ngày cả hai cùng ghé qua đây. Lâu nhất là <strong className="text-blush">{w.checkin_best_streak} ngày liền</strong> không
            ai bỏ lỡ.
          </Line>
        </>
      ),
    })
  }

  if (w.moods_male.length || w.moods_female.length) {
    slides.push({
      key: 'moods',
      render: () => (
        <>
          <Eyebrow>Cảm xúc của một năm</Eyebrow>
          <h2 className="font-display text-4xl text-blush">Mình đã thấy gì nhiều nhất</h2>
          <div className="mt-2 flex w-full max-w-lg flex-col gap-8 sm:flex-row">
            <MoodColumn name={male} moods={w.moods_male} />
            <MoodColumn name={female} moods={w.moods_female} />
          </div>
        </>
      ),
    })
  }

  if (w.favorite_answer) {
    const a = w.favorite_answer
    slides.push({
      key: 'answer',
      render: () => (
        <>
          <Eyebrow>Ngày {fmtDate(a.date)} · {w.answers_both_days} ngày cùng trả lời</Eyebrow>
          <p className="max-w-lg font-display text-2xl leading-snug text-blush text-balance">“{a.question}”</p>
          <div className="grid w-full max-w-xl gap-3 text-left sm:grid-cols-2">
            {[
              [male, a.male_answer],
              [female, a.female_answer],
            ].map(([who, text]) => (
              <div key={who} className="paper max-h-56 overflow-y-auto rounded-2xl p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-700">{who}</p>
                <p className="mt-1 whitespace-pre-wrap font-serif text-[15px] leading-relaxed text-ink">{text}</p>
              </div>
            ))}
          </div>
          {w.guess_rate !== null && (
            <Line>
              Đoán câu của nhau đúng <strong className="text-gold-soft">{Math.round(w.guess_rate * 100)}%</strong>.
            </Line>
          )}
        </>
      ),
    })
  }

  const counts = [
    { Icon: Camera, value: w.photos_count, label: 'tấm ảnh' },
    { Icon: Heart, value: w.chapters_count, label: 'chương kỷ niệm' },
    { Icon: NotebookPen, value: w.notes_count, label: 'note để lại' },
    { Icon: MessageCircle, value: w.chat_count, label: 'tin nhắn lưu giữ' },
  ].filter((c) => c.value > 0)
  if (counts.length) {
    slides.push({
      key: 'counts',
      render: ({ instant }) => (
        <>
          <Eyebrow>Những gì mình đã giữ lại</Eyebrow>
          <div className="grid w-full max-w-lg grid-cols-2 gap-3">
            {counts.map((c) => (
              <Tile key={c.label} {...c} instant={instant} />
            ))}
          </div>
          {w.notes_count > 0 && (
            <Line>
              {male} viết {w.notes_by_male} note, {female} viết {w.notes_by_female} note.
            </Line>
          )}
        </>
      ),
    })
  }

  if (w.bucket_total > 0 || w.places_count > 0) {
    slides.push({
      key: 'together',
      render: ({ instant }) => (
        <>
          <Eyebrow>Cùng nhau</Eyebrow>
          <div className="grid w-full max-w-lg grid-cols-2 gap-3">
            {w.bucket_total > 0 && <Tile Icon={Target} value={w.bucket_done} label={`/${w.bucket_total} điều muốn làm`} instant={instant} />}
            {w.places_count > 0 && <Tile Icon={MapPin} value={w.places_count} label="nơi đã ghim" instant={instant} />}
          </div>
          <Line>Còn nhiều điều để làm cùng nhau lắm.</Line>
        </>
      ),
    })
  }

  if (w.top_month) {
    slides.push({
      key: 'month',
      render: () => (
        <>
          <Eyebrow>Tháng rực rỡ nhất</Eyebrow>
          <h2 className="font-display text-5xl leading-tight text-blush text-balance sm:text-6xl">{monthName(w.top_month.month)}</h2>
          <Line>với {w.top_month.count} kỷ niệm, note và điều đã làm cùng nhau.</Line>
        </>
      ),
    })
  }

  slides.push({
    key: 'end',
    render: ({ onReplay }) => (
      <>
        <Heart className="h-10 w-10 fill-rose-500 text-rose-500" aria-hidden="true" />
        <h2 className="font-display text-5xl leading-tight text-blush text-balance">Cảm ơn vì một năm</h2>
        <Line>
          {w.pings_total > 0 ? `${w.pings_total.toLocaleString('vi-VN')} cái chạm, ` : ''}
          {w.capsules_count > 0 ? `${w.capsules_count} lá thư hẹn giờ, ` : ''}và rất nhiều điều không đếm được.
        </Line>
        <div className="mt-2 flex flex-wrap justify-center gap-3" data-no-tap>
          <button type="button" onClick={onReplay} className="btn-ghost">
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Xem lại
          </button>
          <Link to="/home" className="btn-primary">
            <Home className="h-4 w-4" aria-hidden="true" /> Về trang chính
          </Link>
        </div>
      </>
    ),
  })

  return slides
}
