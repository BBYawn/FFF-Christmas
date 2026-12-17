import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Dices, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { D20 } from './D20'
import { api } from '../lib/api'
import { accentFor } from '../lib/colors'
import { sameKey } from '../lib/order'
import type { Color, Me, PickRow, PublicUser } from '../lib/types'

/** Longer than the dice animation, so the final roll lands before results are acted on. */
const REVEAL_MS = 3000

interface Props {
  token: string
  me: Me
  users: PublicUser[]
  colors: Color[]
  /** Everyone who bid the same points (in current pick order). */
  tieGroup: PickRow[]
  /** Users who still need to roll this round (empty once settled). */
  rollGroup: PickRow[]
  /** Overall position of the first tieGroup member in the pick order. */
  startPosition: number
}

export function TieRollOff({ token, me, users, colors, tieGroup, rollGroup, startPosition }: Props) {
  const [rolling, setRolling] = useState(false)
  const rollIds = new Set(rollGroup.map((r) => r.user_id))
  const needsRoll = rollGroup.length > 1
  const reroll = rollGroup.some((r) => r.roll_round > 0)
  const points = tieGroup[0]?.points ?? 0

  // When a round of rolls completes, keep the results on screen for a moment before
  // anyone still tied is asked to roll again.
  const round = Math.max(0, ...tieGroup.map((r) => r.roll_round))
  const lastRound = useRef(round)
  const [revealing, setRevealing] = useState(false)
  useEffect(() => {
    if (round === lastRound.current) return
    lastRound.current = round
    setRevealing(true)
    const timeout = setTimeout(() => setRevealing(false), REVEAL_MS)
    return () => clearTimeout(timeout)
  }, [round])

  const myRow = rollGroup.find((r) => r.user_id === me.id)
  const canRoll = needsRoll && !revealing && myRow != null && myRow.pending_roll === null

  async function roll() {
    setRolling(true)
    try {
      await api.rollD20(token)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setRolling(false)
    }
  }

  return (
    <motion.section
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-strong relative overflow-hidden rounded-3xl p-5 sm:p-6"
    >
      <div className="pointer-events-none absolute -top-20 -right-20 size-60 rounded-full bg-violet-500/20 blur-3xl" />
      <div className="relative mb-5 flex flex-wrap items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-violet-500/20 text-violet-200">
          <Dices className="size-5" />
        </div>
        <div className="mr-auto">
          <h3 className="text-lg font-bold">
            {revealing
              ? 'The results are in…'
              : needsRoll
                ? reroll
                  ? 'Still tied! Roll again'
                  : `Tie at ${points} points! Roll-off`
                : 'Roll-off settled'}
          </h3>
          <p className="text-sm text-white/60">
            {revealing
              ? 'Let the dice settle.'
              : needsRoll
                ? 'Everyone tied rolls a d20. Highest roll picks first.'
                : 'The dice have spoken. Picking continues in this order.'}
          </p>
        </div>
        {canRoll && (
          <motion.button
            type="button"
            onClick={roll}
            disabled={rolling}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            animate={{ boxShadow: ['0 0 0 0 rgba(167,139,250,0.6)', '0 0 0 14px rgba(167,139,250,0)'] }}
            transition={{ boxShadow: { repeat: Infinity, duration: 1.4 } }}
            className="flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-3 font-semibold text-white disabled:opacity-60"
          >
            {rolling ? <Loader2 className="size-5 animate-spin" /> : <Dices className="size-5" />}
            Roll the d20
          </motion.button>
        )}
      </div>

      <div className="relative flex flex-wrap justify-center gap-3">
        {tieGroup.map((row, i) => {
          const user = users.find((u) => u.id === row.user_id)
          const color = colors.find((c) => c.id === user?.color_id)
          const inRoll = needsRoll && rollIds.has(row.user_id)
          const rolledThisRound = row.pending_roll !== null
          const awaiting = inRoll && !rolledThisRound && !revealing
          const value = inRoll && !revealing ? row.pending_roll : row.last_roll
          const tiedOn = inRoll && row.roll_round > 0 ? row.last_roll : null
          const isMe = row.user_id === me.id
          const stillTied = tieGroup.some((o) => o.user_id !== row.user_id && sameKey(o.sort_key, row.sort_key))
          return (
            <motion.div
              key={row.user_id}
              layout
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className={`flex w-[calc(50%_-_0.375rem)] flex-col items-center gap-2 rounded-2xl border p-3 text-center sm:w-[calc((100%_-_1.5rem)/3)] lg:w-[calc((100%_-_2.25rem)/4)] ${
                isMe ? 'border-white/30 bg-white/10' : 'border-white/5 bg-black/20'
              }`}
            >
              <D20
                value={value}
                rollKey={row.roll_count}
                color={accentFor(color?.hex ?? '#a855f7')}
                size={76}
                waiting={awaiting}
              />
              <div className="font-semibold">
                {user?.name ?? 'Unknown'}
                {isMe && <span className="ml-1 text-xs font-medium text-white/50">(you)</span>}
              </div>
              <div className="text-xs text-white/50">
                {revealing && inRoll && !rolledThisRound
                  ? `Tied on ${row.last_roll}!`
                  : awaiting
                    ? tiedOn !== null
                      ? `Tied on ${tiedOn}, roll again`
                      : 'Waiting to roll…'
                  : inRoll
                    ? 'Rolled, waiting on others'
                    : stillTied
                      ? 'Still tied, rolls again when up'
                      : row.last_roll !== null
                        ? `Picks #${startPosition + i}`
                        : ''}
              </div>
            </motion.div>
          )
        })}
      </div>
    </motion.section>
  )
}
