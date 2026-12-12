import { Crown, Gift, LogOut } from 'lucide-react'
import { ColorSwatch } from './ColorSwatch'
import type { Color, Me, Phase } from '../lib/types'

const PHASE_LABEL: Record<Phase, string> = {
  bidding: 'Bidding open',
  waiting: 'Bids locked',
  picking: 'Picking',
  finished: 'All done',
}

const PHASE_DOT: Record<Phase, string> = {
  bidding: 'bg-green-400',
  waiting: 'bg-amber-300',
  picking: 'bg-red-400',
  finished: 'bg-sky-400',
}

interface Props {
  me: Me
  myColor: Color | undefined
  phase: Phase
  onSignOut: () => void
}

export function Header({ me, myColor, phase, onSignOut }: Props) {
  return (
    <header className="sticky top-0 z-40 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
      <div className="glass-strong mx-auto flex max-w-3xl items-center gap-3 rounded-2xl px-3 py-2.5 sm:px-4">
        <div className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-red-500 to-rose-700">
          <Gift className="size-5 text-white" />
        </div>
        <div className="mr-auto leading-tight">
          <div className="font-bold">FFF Christmas</div>
          <div className="flex items-center gap-1.5 text-xs text-white/55">
            <span className={`size-1.5 rounded-full ${PHASE_DOT[phase]} animate-pulse`} />
            {PHASE_LABEL[phase]}
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-white/5 py-1.5 pr-3 pl-1.5">
          {myColor && <ColorSwatch hex={myColor.hex} size={24} />}
          <span className="text-sm font-semibold">{me.name}</span>
          {me.is_admin && <Crown className="size-3.5 text-amber-300" aria-label="Admin" />}
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="grid size-9 cursor-pointer place-items-center rounded-xl text-white/60 transition hover:bg-white/10 hover:text-white"
          aria-label="Log out"
          title="Log out"
        >
          <LogOut className="size-4.5" />
        </button>
      </div>
    </header>
  )
}
