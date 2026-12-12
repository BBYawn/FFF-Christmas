import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, Sparkles } from 'lucide-react'
import { ColorSwatch } from '../components/ColorSwatch'
import { PickQueue } from '../components/PickQueue'
import { TieRollOff } from '../components/TieRollOff'
import { accentFor, readableText } from '../lib/colors'
import { getTurnInfo } from '../lib/order'
import type { Color, GameState, Me, PickRow, PublicUser } from '../lib/types'

interface Props {
  token: string
  me: Me
  game: GameState
  users: PublicUser[]
  colors: Color[]
  picks: PickRow[]
}

export function PickingPage({ token, me, game, users, colors, picks }: Props) {
  const color = colors.find((c) => c.id === game.current_color_id)
  const colorPicks = picks.filter((p) => p.color_id === game.current_color_id)

  if (!color || colorPicks.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-white/60">
        <Loader2 className="size-7 animate-spin" />
        Setting up the picking order…
      </div>
    )
  }

  const turn = getTurnInfo(colorPicks, game.turn_index)
  const owner = users.find((u) => u.color_id === color.id)
  const currentUser = turn.current ? users.find((u) => u.id === turn.current!.user_id) : undefined
  const currentUserColor = colors.find((c) => c.id === currentUser?.color_id)
  const myTurn = !turn.needsRoll && turn.current?.user_id === me.id
  const rollGroupIds = new Set(turn.needsRoll ? turn.group.map((r) => r.user_id) : [])
  const tieStart = turn.tieGroup.length > 0 ? colorPicks.indexOf(turn.tieGroup[0]) + 1 : 0
  const textOnColor = readableText(color.hex)

  return (
    <div className="space-y-5">
      <motion.section
        key={color.id}
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8"
        style={{
          background: `linear-gradient(135deg, ${color.hex}, ${color.hex}d0 50%, ${color.hex}80)`,
          color: textOnColor,
          boxShadow: `0 24px 70px -28px ${accentFor(color.hex)}`,
        }}
      >
        <div className="pointer-events-none absolute -top-16 -right-10 size-64 rounded-full bg-white/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-sm font-medium uppercase tracking-[0.2em] opacity-75">Now picking</div>
            <div className="text-5xl font-extrabold sm:text-6xl">{color.name}</div>
            {owner && <div className="mt-1 text-sm opacity-75">{owner.name}'s gifts</div>}
          </div>
          <div className="rounded-2xl bg-black/15 px-4 py-2 text-right backdrop-blur">
            <div className="text-xs uppercase tracking-wider opacity-70">Pick</div>
            <div className="text-2xl font-bold tabular-nums">
              {Math.min(game.turn_index + 1, colorPicks.length)}
              <span className="text-base font-medium opacity-60"> / {colorPicks.length}</span>
            </div>
          </div>
        </div>
      </motion.section>

      {owner?.id === me.id && (
        <div className="glass rounded-2xl px-4 py-3 text-sm text-white/70">
          This is your color, so you sit this one out. Enjoy the show!
        </div>
      )}

      {turn.tieGroup.length > 1 && (
        <TieRollOff
          token={token}
          me={me}
          users={users}
          colors={colors}
          tieGroup={turn.tieGroup}
          rollGroup={turn.needsRoll ? turn.group : []}
          startPosition={tieStart}
        />
      )}

      <AnimatePresence mode="wait">
        {!turn.needsRoll && turn.current && currentUser && (
          <motion.section
            key={currentUser.id}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            className={`relative overflow-hidden rounded-3xl p-6 sm:p-7 ${myTurn ? 'glass-strong' : 'glass'}`}
          >
            {myTurn && (
              <motion.div
                className="pointer-events-none absolute inset-0 rounded-3xl ring-2 ring-amber-300"
                animate={{ opacity: [0.35, 1, 0.35] }}
                transition={{ repeat: Infinity, duration: 1.8 }}
              />
            )}
            <div className="relative flex items-center gap-5">
              {currentUserColor && <ColorSwatch hex={currentUserColor.hex} size={64} glow />}
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium uppercase tracking-[0.18em] text-white/50">
                  {myTurn ? 'Your turn!' : 'Currently picking'}
                </div>
                <div className="truncate text-3xl font-extrabold sm:text-4xl">{currentUser.name}</div>
                {myTurn && (
                  <div className="mt-1 flex items-center gap-1.5 text-amber-200">
                    <Sparkles className="size-4" /> Go pick your {color.name.toLowerCase()} gift
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="text-4xl font-extrabold tabular-nums">{turn.current.points}</div>
                <div className="text-xs uppercase tracking-wider text-white/50">points bid</div>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <PickQueue
        picks={colorPicks}
        turnIndex={game.turn_index}
        rollGroupIds={rollGroupIds}
        meId={me.id}
        users={users}
        colors={colors}
      />
    </div>
  )
}
