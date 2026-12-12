import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, Sparkles } from 'lucide-react'
import yourTurnSound from '../assets/your turn to pick.mp3'
import { ColorSwatch } from '../components/ColorSwatch'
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
  const turn = getTurnInfo(colorPicks, game.turn_index)
  const myTurn = !turn.needsRoll && turn.current?.user_id === me.id

  const myTurnKey = myTurn ? `${game.current_color_id}-${game.turn_index}` : null
  const lastPlayedTurn = useRef<string | null>(null)
  useEffect(() => {
    if (!myTurnKey || lastPlayedTurn.current === myTurnKey) return
    lastPlayedTurn.current = myTurnKey
    // Browsers block audio until the user has interacted with the page; ignore that case.
    new Audio(yourTurnSound).play().catch(() => {})
  }, [myTurnKey])

  if (!color || colorPicks.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-white/60">
        <Loader2 className="size-7 animate-spin" />
        Setting up the picking order…
      </div>
    )
  }

  const owner = users.find((u) => u.color_id === color.id)
  const currentUser = turn.current ? users.find((u) => u.id === turn.current!.user_id) : undefined
  const currentUserColor = colors.find((c) => c.id === currentUser?.color_id)
  const tieStart = turn.tieGroup.length > 0 ? colorPicks.indexOf(turn.tieGroup[0]) + 1 : 0
  const textOnColor = readableText(color.hex)

  return (
    <div className="space-y-4 pb-36 sm:space-y-5 sm:pb-44">
      <motion.section
        key={color.id}
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="relative flex min-h-52 flex-col justify-end overflow-hidden rounded-3xl p-6 sm:min-h-80 sm:p-12"
        style={{
          background: `linear-gradient(135deg, ${color.hex}, ${color.hex}d0 50%, ${color.hex}80)`,
          color: textOnColor,
          boxShadow: `0 24px 70px -28px ${accentFor(color.hex)}`,
        }}
      >
        <div className="pointer-events-none absolute -top-20 -right-12 size-80 rounded-full bg-white/20 blur-3xl" />
        <div className="relative flex items-end justify-between gap-4 sm:gap-6">
          <div className="min-w-0">
            <div className="text-sm font-medium uppercase tracking-[0.2em] opacity-75 sm:text-lg">Now picking</div>
            <div className="text-5xl leading-none font-extrabold break-words sm:text-8xl">{color.name}</div>
            {owner && <div className="mt-2 text-sm opacity-75 sm:mt-3 sm:text-lg">{owner.name}'s gifts</div>}
          </div>
          <div className="shrink-0 rounded-2xl bg-black/15 px-3 py-2 text-right backdrop-blur sm:px-5 sm:py-3">
            <div className="text-xs uppercase tracking-wider opacity-70 sm:text-sm">Pick</div>
            <div className="text-2xl font-bold tabular-nums sm:text-5xl">
              {Math.min(game.turn_index + 1, colorPicks.length)}
              <span className="text-base font-medium opacity-60 sm:text-2xl"> / {colorPicks.length}</span>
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

      <div className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-[max(1rem,env(safe-area-inset-bottom))]">
        <AnimatePresence mode="wait">
          {!turn.needsRoll && turn.current && currentUser && (
            <motion.section
              key={currentUser.id}
              initial={{ opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 60 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-ink-900/85 p-4 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-6"
            >
              {currentUserColor && (
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-1"
                  style={{ background: accentFor(currentUserColor.hex) }}
                />
              )}
              {myTurn && (
                <motion.div
                  className="pointer-events-none absolute inset-0 rounded-3xl ring-2 ring-amber-300 ring-inset"
                  animate={{ opacity: [0.35, 1, 0.35] }}
                  transition={{ repeat: Infinity, duration: 1.8 }}
                />
              )}
              <div className="relative flex items-center gap-3 sm:gap-6">
                {currentUserColor && <ColorSwatch hex={currentUserColor.hex} size={48} glow className="sm:scale-125" />}
                <div className="min-w-0 flex-1 sm:pl-2">
                  <div className="text-xs font-medium uppercase tracking-[0.18em] text-white/50 sm:text-sm">
                    {myTurn ? 'Your turn!' : 'Now picking'}
                  </div>
                  <div className="text-3xl leading-tight font-extrabold break-words sm:text-5xl">{currentUser.name}</div>
                  {myTurn && (
                    <div className="mt-0.5 flex items-center gap-1.5 text-sm text-amber-200 sm:text-base">
                      <Sparkles className="size-4 shrink-0" /> Go pick your {color.name.toLowerCase()} gift
                    </div>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-4xl leading-none font-extrabold tabular-nums sm:text-6xl">{turn.current.points}</div>
                  <div className="mt-1 text-[10px] uppercase tracking-wider text-white/50 sm:text-xs">points bid</div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
