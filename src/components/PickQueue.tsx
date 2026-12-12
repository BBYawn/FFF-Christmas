import { motion } from 'framer-motion'
import { Check, Dices } from 'lucide-react'
import { ColorSwatch } from './ColorSwatch'
import { sameKey } from '../lib/order'
import type { Color, PickRow, PublicUser } from '../lib/types'

interface Props {
  picks: PickRow[]
  turnIndex: number
  rollGroupIds: Set<number>
  meId: number
  users: PublicUser[]
  colors: Color[]
}

export function PickQueue({ picks, turnIndex, rollGroupIds, meId, users, colors }: Props) {
  return (
    <section className="glass rounded-3xl p-4 sm:p-5">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-white/50">Picking order</h3>
      <ol className="space-y-1.5">
        {picks.map((row, i) => {
          const user = users.find((u) => u.id === row.user_id)
          const color = colors.find((c) => c.id === user?.color_id)
          const done = i < turnIndex
          const now = i === turnIndex || rollGroupIds.has(row.user_id)
          const tied = picks.some((o) => o.user_id !== row.user_id && sameKey(o.sort_key, row.sort_key))
          const isMe = row.user_id === meId
          return (
            <motion.li
              key={row.user_id}
              layout
              transition={{ type: 'spring', stiffness: 300, damping: 32 }}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                now ? 'bg-white/12 ring-1 ring-white/25' : done ? 'opacity-45' : 'bg-white/[0.03]'
              }`}
            >
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold tabular-nums ${
                  now ? 'bg-amber-400 text-ink-950' : 'bg-white/10 text-white/70'
                }`}
              >
                {done ? <Check className="size-4" /> : i + 1}
              </span>
              {color && <ColorSwatch hex={color.hex} size={18} />}
              <span className={`flex-1 truncate font-medium ${done ? 'line-through decoration-white/30' : ''}`}>
                {user?.name ?? 'Unknown'}
                {isMe && <span className="ml-1.5 text-xs font-normal text-white/50">you</span>}
              </span>
              {tied && !done && (
                <span className="rounded-md bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-200">
                  Tied
                </span>
              )}
              {row.last_roll !== null && (
                <span className="flex items-center gap-1 text-xs text-violet-200/80" title="Tie-break roll">
                  <Dices className="size-3.5" /> {row.last_roll}
                </span>
              )}
              <span className="w-14 text-right text-sm font-semibold tabular-nums text-white/80">
                {row.points}
                <span className="ml-0.5 text-xs font-normal text-white/40">pts</span>
              </span>
            </motion.li>
          )
        })}
      </ol>
    </section>
  )
}
