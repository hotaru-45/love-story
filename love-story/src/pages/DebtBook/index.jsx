import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, KeyRound, Lock } from 'lucide-react'
import { usePreferences } from '../../hooks/preferencesContext'
import InlineError from '../../components/ui/InlineError'
import {
  DEBT_LOCKED,
  createDebtItem,
  deleteDebtItem,
  fetchDebtPage,
  lockDebt,
  saveDebtReply,
  updateDebtGate,
  updateDebtInvitation,
  updateDebtItem,
} from '../../utils/loveStoryApi'
import Gate from './Gate'
import Hero from './Hero'
import Wardrobe from './Wardrobe'
import Rituals from './Rituals'
import OrdinaryDay from './OrdinaryDay'
import Afterword from './Afterword'
import WeddingInvitation from './WeddingInvitation'
import Ledger from './Ledger'
import AntdRoot from '../../components/AntdRoot'
import { pauseAppearance } from '../../utils/theme'
import './debtBook.css'

const DebtEditor = lazy(() => import('./DebtEditor'))
const ReplyEditor = lazy(() => import('./ReplyEditor'))
const InvitationEditor = lazy(() => import('./InvitationEditor'))
const SecretSettings = lazy(() => import('./SecretSettings'))

// Theme antd riêng cho trang ẩn "Anh nợ em": son đỏ cũ, không hồng.
const DEBT_TOKEN = { colorPrimary: '#7d2b22', colorLink: '#7d2b22', colorBgElevated: '#f7f0e3', borderRadius: 6 }

// Trang ẩn "Anh nợ em" (spec: docs/superpowers/specs/2026-12-10-anh-no-em-design.md).
function DebtBook() {
  const { lite } = usePreferences()
  const navigate = useNavigate()
  const [state, setState] = useState({ status: 'loading' }) // loading | locked | error | ready
  const [editing, setEditing] = useState(null) // null | {kind:'item', item?} | {kind:'reply', item} | {kind:'invitation'} | {kind:'secret'}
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

  async function saveReply(item, reply) {
    const saved = await saveDebtReply({ _id: item._id, reply })
    patchPage((p) => ({ ...p, items: p.items.map((i) => (i._id === saved._id ? saved : i)) }))
  }

  async function removeReply(item) {
    setActionError('')
    try {
      await saveReply(item, '')
    } catch (err) {
      setActionError(err.message)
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
  const replies = page?.items.filter((i) => i.reply).length || 0

  return (
    <div className={`debt-page ${lite ? 'lite-mode' : ''}`}>
      <div className="debt-grain" aria-hidden="true" />
      <div className="debt-vignette" aria-hidden="true" />

      <nav className="fixed left-0 top-0 z-30 p-3 sm:p-5" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
        <Link
          to="/home"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ash/85 px-4 text-sm text-dust backdrop-blur-sm transition-colors hover:text-faded"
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
          <Hero total={total} />

          <WeddingInvitation
            invitation={page.invitation}
            canWrite={page.can_write}
            onEdit={() => setEditing({ kind: 'invitation' })}
          />

          <Wardrobe />

          <Rituals />

          <Ledger
            items={page.items}
            canWrite={page.can_write}
            onAdd={() => setEditing({ kind: 'item' })}
            onEdit={(item) => setEditing({ kind: 'item', item })}
            onDelete={removeItem}
            canReply={page.can_reply}
            onReply={(item) => setEditing({ kind: 'reply', item })}
            onDeleteReply={removeReply}
          />

          {actionError && (
            <div className="mx-auto max-w-md px-6">
              <InlineError message={actionError} />
            </div>
          )}

          <OrdinaryDay />

          <Afterword total={total} replies={replies} signature={page.invitation.groom} />

          <footer className="relative z-10 flex flex-wrap items-center justify-center gap-2 bg-[#1e1610] px-6 pb-12 pt-2 text-sm text-vellum/80">
            {page.can_write && (
              <button
                type="button"
                onClick={() => setEditing({ kind: 'secret' })}
                className="inline-flex min-h-11 items-center gap-2 px-3 transition-colors hover:text-vellum"
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Đổi câu hỏi bí mật
              </button>
            )}
            <button
              type="button"
              onClick={relock}
              className="inline-flex min-h-11 items-center gap-2 px-3 transition-colors hover:text-vellum"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              Khoá trang này lại
            </button>
          </footer>
        </main>
      )}

      <Suspense fallback={null}>
        {editing?.kind === 'item' && (
          <DebtEditor item={editing.item} onSave={saveItem} onClose={() => setEditing(null)} />
        )}
        {editing?.kind === 'reply' && (
          <ReplyEditor item={editing.item} onSave={saveReply} onClose={() => setEditing(null)} />
        )}
        {editing?.kind === 'invitation' && (
          <InvitationEditor invitation={page.invitation} onSave={saveInvitation} onClose={() => setEditing(null)} />
        )}
        {editing?.kind === 'secret' && (
          <SecretSettings question={page.question} onSave={saveSecret} onClose={() => setEditing(null)} />
        )}
      </Suspense>
    </div>
  )
}

export default function DebtBookPage() {
  // Trang này có màu giấy úa riêng, không theo bộ màu ở bảng "Trang trí".
  useLayoutEffect(() => pauseAppearance(), [])
  return (
    <AntdRoot token={DEBT_TOKEN}>
      <DebtBook />
    </AntdRoot>
  )
}
