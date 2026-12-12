import { useCallback, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { ChevronRight, Crown, Dices, Flag, Loader2, Lock, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog, type ConfirmOptions } from './ConfirmDialog'
import { api } from '../lib/api'
import { getTurnInfo } from '../lib/order'
import type { GameState, PickRow, PublicUser } from '../lib/types'

interface Props {
  token: string
  game: GameState
  picks: PickRow[]
  users: PublicUser[]
}

export function AdminBar({ token, game, picks, users }: Props) {
  const [confirm, setConfirm] = useState<ConfirmOptions | null>(null)
  const [busy, setBusy] = useState(false)

  const run = useCallback(async (action: () => Promise<void>, success?: string) => {
    setBusy(true)
    try {
      await action()
      if (success) toast.success(success)
      return true
    } catch (err) {
      toast.error((err as Error).message)
      return false
    } finally {
      setBusy(false)
    }
  }, [])

  const confirmAndRun = async () => {
    if (!confirm) return
    const ok = await run(async () => {
      await confirm.onConfirm()
    })
    if (ok) setConfirm(null)
  }

  const askReset = () =>
    setConfirm({
      title: 'Reset everything?',
      body: 'All bids and picking progress will be cleared and everyone goes back to bidding. Passwords are kept.',
      confirmLabel: 'Reset',
      tone: 'danger',
      onConfirm: () => api.resetGame(token),
    })

  const nameOf = (id: number) => users.find((u) => u.id === id)?.name ?? 'Someone'

  const colorPicks = picks.filter((p) => p.color_id === game.current_color_id)
  const turn = getTurnInfo(colorPicks, game.turn_index)
  const nextUp = colorPicks[game.turn_index + 1]

  return (
    <>
      <motion.section
        layout
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass relative overflow-hidden rounded-3xl border-amber-300/25 p-4 sm:p-5"
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-amber-400/10 via-transparent to-transparent" />
        <div className="relative flex flex-wrap items-center gap-3">
          <div className="mr-auto flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-amber-200">
            <Crown className="size-4" /> Admin controls
          </div>

          {game.phase === 'bidding' && (
            <AdminButton
              tone="primary"
              disabled={busy}
              onClick={() =>
                setConfirm({
                  title: 'Lock bids and start picking?',
                  body: 'Nobody will be able to change their bids after this. A random color is chosen and its picking order starts right away.',
                  confirmLabel: 'Lock bids',
                  onConfirm: () => api.lockBidding(token),
                })
              }
            >
              <Lock className="size-4" /> Lock bids &amp; start picking
            </AdminButton>
          )}

          {game.phase === 'picking' && turn.needsRoll && (
            <AdminButton tone="secondary" disabled={busy} onClick={() => run(() => api.adminRollAll(token))}>
              <Dices className="size-4" /> Roll all
            </AdminButton>
          )}

          {game.phase === 'picking' && (
            <AdminButton
              tone="primary"
              disabled={busy || turn.needsRoll || colorPicks.length === 0}
              onClick={() => run(() => api.nextTurn(token))}
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : turn.needsRoll ? (
                <Dices className="size-4" />
              ) : turn.isLastTurn ? (
                <Flag className="size-4" />
              ) : (
                <ChevronRight className="size-4" />
              )}
              {turn.needsRoll
                ? 'Waiting for roll-off…'
                : turn.isLastTurn
                  ? 'Finish this color'
                  : `Next: ${nextUp ? nameOf(nextUp.user_id) : 'next picker'}`}
            </AdminButton>
          )}

          {game.phase !== 'bidding' && (
            <AdminButton tone="danger" disabled={busy} onClick={askReset}>
              <RotateCcw className="size-4" /> Reset
            </AdminButton>
          )}
        </div>
      </motion.section>

      <ConfirmDialog options={confirm} busy={busy} onCancel={() => setConfirm(null)} onConfirm={confirmAndRun} />
    </>
  )
}

function AdminButton({
  children,
  tone,
  disabled,
  onClick,
}: {
  children: ReactNode
  tone: 'primary' | 'secondary' | 'danger'
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      disabled={disabled}
      className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
        tone === 'primary'
          ? 'bg-amber-400 text-ink-950 hover:bg-amber-300'
          : tone === 'secondary'
            ? 'border border-violet-400/30 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25'
            : 'border border-red-400/30 bg-red-500/10 text-red-300 hover:bg-red-500/20'
      }`}
    >
      {children}
    </motion.button>
  )
}
