import { AnimatePresence, motion } from 'framer-motion'
import { AdminBar } from '../components/AdminBar'
import { Header } from '../components/Header'
import type { GameData } from '../hooks/useGameState'
import type { GameState, Me } from '../lib/types'
import { BiddingPage } from './BiddingPage'
import { FinishedPage } from './FinishedPage'
import { PickingPage } from './PickingPage'
import { WaitingPage } from './WaitingPage'

interface Props {
  token: string
  me: Me
  data: GameData & { game: GameState }
  onSignOut: () => void
}

export function MainScreen({ token, me, data, onSignOut }: Props) {
  const { game, users, colors, picks } = data
  const myColor = colors.find((c) => c.id === me.color_id)
  const adminName = users.find((u) => u.is_admin)?.name ?? 'the admin'

  return (
    <div className="min-h-dvh">
      <Header me={me} myColor={myColor} phase={game.phase} onSignOut={onSignOut} />
      <main className="mx-auto w-full max-w-3xl space-y-5 px-4 pt-2 pb-10">
        {me.is_admin && <AdminBar token={token} game={game} colors={colors} picks={picks} users={users} />}

        <AnimatePresence mode="wait">
          <motion.div
            key={game.phase}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            {game.phase === 'bidding' && (
              <BiddingPage token={token} me={me} users={users} colors={colors} budget={game.budget} />
            )}
            {game.phase === 'waiting' && <WaitingPage colors={colors} adminName={adminName} isAdmin={me.is_admin} />}
            {game.phase === 'picking' && (
              <PickingPage token={token} me={me} game={game} users={users} colors={colors} picks={picks} />
            )}
            {game.phase === 'finished' && <FinishedPage colors={colors} isAdmin={me.is_admin} />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
