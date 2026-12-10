import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { PenLine, Undo2 } from 'lucide-react'
import { usePreferences } from '../../hooks/preferencesContext'
import { deckleClip } from './paper'
import HangingAttire from './WeddingAttire'

const EASE = [0.22, 1, 0.36, 1]

// Tấm thiệp cưới không bao giờ được gửi (spec §6.3):
// sealed → opening (nắp lật, thiệp trượt lên) → veiled (giấy can) → open.
export default function WeddingInvitation({ invitation, canWrite, onEdit }) {
  const { reducedMotion: prefReduced, lite } = usePreferences()
  const sysReduced = useReducedMotion()
  // spec §3: giảm chuyển động hoặc chế độ nhẹ thì mở thiệp ngay, không diễn hoạt.
  const still = prefReduced || lite || sysReduced
  const [phase, setPhase] = useState('sealed')
  // Cất thiệp vào lại thì đưa focus về phong bì (lần đầu vào trang thì không).
  const [resealed, setResealed] = useState(false)

  function open() {
    setPhase(still ? 'veiled' : 'opening')
  }

  return (
    <section aria-labelledby="invitation-title" className="relative z-10 px-5 py-24 sm:py-32">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.4em] text-dust">Phần I</p>
        <h2 id="invitation-title" className="mt-4 font-display text-3xl italic text-faded sm:text-4xl">
          Tấm thiệp không bao giờ được gửi
        </h2>
      </div>

      <div className="relative mx-auto mt-14 w-full max-w-xl">
        <div className="mb-10 lg:mb-0">
          <HangingAttire still={still} />
        </div>
        <AnimatePresence mode="wait">
          {phase === 'sealed' || phase === 'opening' ? (
            <motion.div key="envelope" exit={{ opacity: 0, y: 30, transition: { duration: 0.6, ease: EASE } }}>
              <Envelope
                opening={phase === 'opening'}
                focusOnMount={resealed}
                onOpen={open}
                onOpened={() => setPhase('veiled')}
              />
            </motion.div>
          ) : (
            <motion.div
              key="card"
              initial={{ opacity: 0, y: 40, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 1.1, ease: EASE }}
            >
              <InvitationCard
                invitation={invitation}
                veiled={phase === 'veiled'}
                onLift={() => setPhase('open')}
              />
              {phase === 'open' && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setResealed(true)
                      setPhase('sealed')
                    }}
                    className="inline-flex min-h-11 items-center gap-2 px-4 text-sm text-dust transition-colors hover:text-faded"
                  >
                    <Undo2 className="h-4 w-4" aria-hidden="true" />
                    Cất thiệp vào phong bì
                  </button>
                  {canWrite && (
                    <button
                      type="button"
                      onClick={onEdit}
                      className="inline-flex min-h-11 items-center gap-2 border border-foil/40 px-4 text-sm text-faded transition-colors hover:bg-foil/10"
                    >
                      <PenLine className="h-4 w-4" aria-hidden="true" />
                      Sửa lời trên thiệp
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}

function Envelope({ opening, focusOnMount, onOpen, onOpened }) {
  const ref = useRef(null)
  useEffect(() => {
    if (focusOnMount) ref.current?.focus({ preventScroll: true })
  }, [focusOnMount])
  // aria-disabled thay cho disabled: nút disabled làm focus rơi về <body> khi đang mở.
  return (
    <div className="flex flex-col items-center">
      <button
        ref={ref}
        type="button"
        onClick={() => !opening && onOpen()}
        aria-disabled={opening}
        aria-label="Mở tấm thiệp cưới"
        className="debt-envelope group block cursor-pointer aria-disabled:cursor-default"
      >
        <span className="debt-envelope__back" aria-hidden="true" />
        {/* thiệp nằm trong phong bì, trượt lên khi mở */}
        <motion.span
          className="debt-envelope__card debt-paper flex items-start justify-center pt-[6%]"
          aria-hidden="true"
          initial={false}
          animate={opening ? { y: '-58%' } : { y: 0 }}
          transition={{ delay: opening ? 0.75 : 0, duration: 1.1, ease: EASE }}
          onAnimationComplete={() => opening && setTimeout(onOpened, 350)}
        >
          <span className="font-display text-4xl text-seal/80 letterpress">囍</span>
        </motion.span>
        <span className="debt-envelope__front" aria-hidden="true" />
        <motion.span
          className="debt-envelope__flap"
          aria-hidden="true"
          initial={false}
          animate={opening ? { rotateX: 180, zIndex: 1 } : { rotateX: 0, zIndex: 4 }}
          transition={{ duration: 0.8, ease: EASE, zIndex: { delay: opening ? 0.35 : 0 } }}
        />
        {/* tem sáp ở mũi nắp */}
        <motion.span
          className="wax absolute left-1/2 top-[58%] z-[5] aspect-square h-[22%]"
          aria-hidden="true"
          style={{ x: '-50%', y: '-50%' }}
          initial={false}
          animate={opening ? { opacity: 0, scale: 1.15 } : { opacity: 1, scale: 1 }}
          transition={{ duration: 0.35 }}
        >
          <span className="wax__inner font-display text-[clamp(1.4rem,5vw,2.2rem)]">囍</span>
        </motion.span>
      </button>
      <p className="mt-6 text-xs uppercase tracking-[0.35em] text-dust transition-opacity" aria-hidden="true">
        {opening ? 'Đang mở…' : 'Chạm vào tem sáp để mở'}
      </p>
    </div>
  )
}

// show: children thường là phần tử JSX (luôn truthy), nên chỗ gọi phải tự nói có gì để hiện không.
function Row({ label, show = true, children, className = '' }) {
  if (!show || !children) return null
  return (
    <div className={className}>
      {label && <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.35em] text-umber/75">{label}</p>}
      <div className="mt-1.5">{children}</div>
    </div>
  )
}

function InvitationCard({ invitation: inv, veiled, onLift }) {
  const clip = useMemo(() => deckleClip(11, 36, 0.7), [])
  // Nhấc giấy can thì nút đang focus biến mất: chuyển focus sang tấm thiệp.
  const articleRef = useRef(null)
  const wasVeiled = useRef(veiled)
  useEffect(() => {
    if (wasVeiled.current && !veiled) articleRef.current?.focus({ preventScroll: true })
    wasVeiled.current = veiled
  }, [veiled])
  const groom = inv.groom || 'Anh'
  const bride = inv.bride || 'Em'

  return (
    <div className="relative">
      <article
        ref={articleRef}
        tabIndex={-1}
        aria-label={`Thiệp cưới của ${groom} và ${bride}. Thiệp này chưa từng được gửi đi.`}
        className="debt-paper relative overflow-hidden outline-none px-7 py-14 text-center sm:px-14 sm:py-16"
        style={{ clipPath: clip }}
      >
        <span className="foil-frame" aria-hidden="true" />

        <div className="relative z-[1]">
          <p className="font-display text-6xl leading-none text-seal letterpress sm:text-7xl" aria-hidden="true">
            囍
          </p>

          {(inv.groom_family || inv.bride_family) && (
            <div className="mt-8 grid grid-cols-2 gap-5 text-[13px] leading-relaxed text-umber/85 letterpress">
              <Row label="Nhà trai">{inv.groom_family}</Row>
              <Row label="Nhà gái">{inv.bride_family}</Row>
            </div>
          )}

          <p className="mt-9 text-[11px] font-semibold uppercase tracking-[0.32em] text-umber/80">
            Trân trọng báo tin lễ thành hôn của
          </p>

          <div className="mt-6 flex flex-col items-center gap-1">
            <p className="text-[10px] uppercase tracking-[0.35em] text-umber/70">Chú rể</p>
            <p className="font-script text-5xl leading-tight text-umber letterpress sm:text-6xl">{groom}</p>
            <p className="my-1 font-display text-2xl italic text-foil" aria-hidden="true">
              &amp;
            </p>
            <p className="font-script text-5xl leading-tight text-umber letterpress sm:text-6xl">{bride}</p>
            <p className="text-[10px] uppercase tracking-[0.35em] text-umber/70">Cô dâu</p>
          </div>

          <div className="mx-auto mt-9 h-px w-24 bg-foil/60" aria-hidden="true" />

          <div className="mt-8 space-y-6 font-display text-umber letterpress">
            <Row label="Hôn lễ được cử hành vào" show={Boolean(inv.date_text || inv.lunar_text)}>
              {inv.date_text && <p className="text-2xl leading-snug">{inv.date_text}</p>}
              {inv.lunar_text && <p className="mt-1 text-base italic text-umber/75">{inv.lunar_text}</p>}
            </Row>
            <Row label="Tại" show={Boolean(inv.place_text)}>
              <p className="text-xl leading-snug">{inv.place_text}</p>
            </Row>
          </div>

          {inv.verse && (
            <p className="mx-auto mt-10 max-w-sm font-display text-lg italic leading-relaxed text-umber/85">“{inv.verse}”</p>
          )}
          {inv.closing && <p className="mx-auto mt-8 max-w-sm text-[13px] leading-relaxed text-umber/80">{inv.closing}</p>}

          <div className="mt-12 flex justify-center">
            <p className="never-sent px-4 py-2 text-[11px] font-bold uppercase tracking-[0.28em]">
              Thiệp này chưa từng được gửi đi
            </p>
          </div>
        </div>
      </article>

      {/* Lớp giấy can in tên hai người, nhấc lên mới thấy thiệp */}
      <AnimatePresence>
        {veiled && (
          <motion.div
            key="vellum"
            className="vellum-sheet absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
            style={{ clipPath: clip }}
            exit={{ y: '-14%', opacity: 0, rotate: -1.5, transition: { duration: 1, ease: EASE } }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-umber/80">Lễ thành hôn</p>
            <p className="mt-5 flex flex-col items-center font-script text-5xl leading-tight text-umber sm:text-6xl">
              <span>{groom}</span>
              <span className="font-display text-3xl italic text-foil" aria-hidden="true">
                &amp;
              </span>
              <span>{bride}</span>
            </p>
            <div className="mx-auto mt-6 h-px w-20 bg-foil/70" aria-hidden="true" />
            <button
              type="button"
              onClick={onLift}
              autoFocus
              className="mt-10 inline-flex min-h-11 items-center border border-umber/40 px-6 text-xs font-semibold uppercase tracking-[0.3em] text-umber transition-colors hover:bg-umber/5"
            >
              Nhấc lớp giấy can
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
