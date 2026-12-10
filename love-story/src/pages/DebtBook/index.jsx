import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, KeyRound, Lock } from 'lucide-react'
import { usePreferences } from '../../hooks/preferencesContext'
import InlineError from '../../components/ui/InlineError'
import {
  DEBT_LOCKED,
  createDebtItem,
  deleteDebtItem,
  fetchDebtPage,
  lockDebt,
  updateDebtGate,
  updateDebtInvitation,
  updateDebtItem,
} from '../../utils/loveStoryApi'
import Gate from './Gate'
import WeddingInvitation from './WeddingInvitation'
import Ledger from './Ledger'
import DebtEditor from './DebtEditor'
import InvitationEditor from './InvitationEditor'
import SecretSettings from './SecretSettings'
import './debtBook.css'

const EASE = [0.22, 1, 0.36, 1]

const PROLOGUE = ['Có những thứ anh đã hứa trong lòng,', 'nhưng không bao giờ trao được cho em.']

// Trang ẩn "Anh nợ em" (spec: docs/superpowers/specs/2026-12-10-anh-no-em-design.md).
export default function DebtBookPage() {
  const { lite } = usePreferences()
  const navigate = useNavigate()
  const [state, setState] = useState({ status: 'loading' }) // loading | locked | error | ready
  const [editing, setEditing] = useState(null) // null | {kind:'item', item?} | {kind:'invitation'} | {kind:'secret'}
  const [actionError, setActionError] = useState('')

  const load = useCallback(async () => {
    try {
      const page = await fetchDebtPage()
      setState({ status: 'ready', page })
    } catch (err) {
      if (err.message === DEBT_LOCKED) setState({ status: 'locked' })
      else setState({ status: 'error', message: err.message })
    }
  }, [])

  useEffect(() => {
    const t = setTimeout(load, 0)
    return () => clearTimeout(t)
  }, [load])

  useEffect(() => {
    const prev = document.title
    document.title = 'Anh nợ em'
    return () => {
      document.title = prev
    }
  }, [])

  const onUnlocked = useCallback(() => {
    setState({ status: 'loading' })
    load()
  }, [load])

  const patchPage = (fn) => setState((s) => (s.status === 'ready' ? { ...s, page: fn(s.page) } : s))

  async function saveItem(values) {
    const current = editing?.item
    if (current) {
      const saved = await updateDebtItem({ _id: current._id, ...values })
      patchPage((p) => ({ ...p, items: p.items.map((i) => (i._id === saved._id ? saved : i)) }))
    } else {
      const saved = await createDebtItem(values)
      patchPage((p) => ({ ...p, items: [...p.items, saved] }))
    }
  }

  async function removeItem(item) {
    setActionError('')
    try {
      await deleteDebtItem(item._id)
      patchPage((p) => ({ ...p, items: p.items.filter((i) => i._id !== item._id) }))
    } catch (err) {
      setActionError(err.message)
    }
  }

  async function saveInvitation(values) {
    const invitation = await updateDebtInvitation(values)
    patchPage((p) => ({ ...p, invitation }))
  }

  async function saveSecret(values) {
    const gate = await updateDebtGate(values)
    patchPage((p) => ({ ...p, question: gate.question }))
  }

  async function relock() {
    setActionError('')
    try {
      await lockDebt()
      navigate('/home', { replace: true })
    } catch (err) {
      setActionError(err.message)
    }
  }

  const page = state.page
  const total = page?.items.length || 0

  return (
    <div className={`debt-page ${lite ? 'lite-mode' : ''}`}>
      <div className="debt-grain" aria-hidden="true" />
      <div className="debt-vignette" aria-hidden="true" />

      <nav className="fixed left-0 top-0 z-30 p-3 sm:p-5" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
        <Link
          to="/home"
          className="inline-flex min-h-11 items-center gap-2 px-3 text-sm text-dust transition-colors hover:text-faded"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Về lại
        </Link>
      </nav>

      {state.status === 'loading' && (
        <div className="relative z-10 flex min-h-svh items-center justify-center" role="status">
          <p className="font-display text-lg italic text-dust">Đang lật lại trang sổ…</p>
        </div>
      )}

      {state.status === 'error' && (
        <div className="relative z-10 mx-auto flex min-h-svh max-w-md items-center px-6">
          <InlineError message={state.message} onRetry={onUnlocked} className="w-full" />
        </div>
      )}

      {state.status === 'locked' && <Gate onUnlocked={onUnlocked} />}

      {state.status === 'ready' && (
        <main className="relative z-10">
          <Prologue />

          <WeddingInvitation
            invitation={page.invitation}
            canWrite={page.can_write}
            onEdit={() => setEditing({ kind: 'invitation' })}
          />

          <Ledger
            items={page.items}
            mePartner={page.me_partner}
            canWrite={page.can_write}
            onAdd={() => setEditing({ kind: 'item' })}
            onEdit={(item) => setEditing({ kind: 'item', item })}
            onDelete={removeItem}
          />

          {actionError && (
            <div className="mx-auto max-w-md px-6">
              <InlineError message={actionError} />
            </div>
          )}

          <Epilogue total={total} />

          <footer className="relative z-10 flex flex-wrap items-center justify-center gap-2 px-6 pb-16 text-sm">
            {page.can_write && (
              <button
                type="button"
                onClick={() => setEditing({ kind: 'secret' })}
                className="inline-flex min-h-11 items-center gap-2 px-3 text-dust transition-colors hover:text-faded"
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Đổi câu hỏi bí mật
              </button>
            )}
            <button
              type="button"
              onClick={relock}
              className="inline-flex min-h-11 items-center gap-2 px-3 text-dust transition-colors hover:text-faded"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              Khoá trang này lại
            </button>
          </footer>
        </main>
      )}

      {editing?.kind === 'item' && (
        <DebtEditor item={editing.item} side={page?.me_partner} onSave={saveItem} onClose={() => setEditing(null)} />
      )}
      {editing?.kind === 'invitation' && (
        <InvitationEditor invitation={page.invitation} onSave={saveInvitation} onClose={() => setEditing(null)} />
      )}
      {editing?.kind === 'secret' && (
        <SecretSettings question={page.question} onSave={saveSecret} onClose={() => setEditing(null)} />
      )}
    </div>
  )
}

function Prologue() {
  return (
    <header className="relative z-10 flex min-h-[88svh] flex-col items-center justify-center px-6 text-center">
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.6 }}
        className="text-[11px] font-medium uppercase tracking-[0.5em] text-dust"
      >
        Sổ nợ
      </motion.p>
      <h1 className="mt-6 font-display text-5xl italic text-faded sm:text-7xl">
        <motion.span
          className="block"
          initial={{ opacity: 0, filter: 'blur(6px)' }}
          animate={{ opacity: 1, filter: 'blur(0px)' }}
          transition={{ duration: 2, ease: EASE, delay: 0.3 }}
        >
          Anh nợ em
        </motion.span>
      </h1>
      <div className="mt-10 space-y-2 font-display text-xl leading-relaxed text-faded/90 sm:text-2xl">
        {PROLOGUE.map((line, i) => (
          <motion.p
            key={line}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.6, ease: EASE, delay: 1.4 + i * 1.3 }}
          >
            {line}
          </motion.p>
        ))}
      </div>
    </header>
  )
}

function Epilogue({ total }) {
  return (
    <section aria-label="Lời kết" className="relative z-10 px-6 py-28 text-center sm:py-36">
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 2 }}
      >
        <div className="debt-rule mx-auto max-w-xs" aria-hidden="true" />
        <p className="mt-12 font-display text-3xl text-faded sm:text-4xl">
          Tổng cộng <span className="italic">{total}</span> món nợ.
        </p>
        <p className="mt-3 font-display text-2xl italic text-dust sm:text-3xl">Không món nào trả được.</p>
        <p className="mx-auto mt-14 max-w-md font-display text-lg leading-relaxed text-faded/85">
          Nếu có kiếp sau, anh xin được trả em cả vốn lẫn lời.
        </p>
      </motion.div>
    </section>
  )
}
