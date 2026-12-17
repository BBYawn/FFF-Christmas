import { Crown, LogOut, Volume2, VolumeX } from 'lucide-react'
import fffLogo from '../assets/fff.jpg'
import { ColorSwatch } from './ColorSwatch'
import { toggleMuted, unlockAudio, useAudioUnlocked, useSoundMuted } from '../lib/sound'
import type { Color, Me, Phase } from '../lib/types'

const PHASE_LABEL: Record<Phase, string> = {
  bidding: 'Bidding open',
  waiting: 'Choosing next color',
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
  const unlocked = useAudioUnlocked()
  const muted = useSoundMuted()
  const soundLabel = !unlocked ? 'Tap to enable sound' : muted ? 'Unmute' : 'Mute'

  return (
    <header className="sticky top-0 z-40 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
      <div className="glass-strong mx-auto flex max-w-3xl items-center gap-2 rounded-2xl px-3 py-2.5 sm:gap-3 sm:px-4">
        <img src={fffLogo} alt="FFF" className="size-9 rounded-xl object-cover ring-1 ring-white/15" />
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
          onClick={unlocked ? toggleMuted : unlockAudio}
          className={`grid size-9 cursor-pointer place-items-center rounded-xl transition hover:bg-white/10 ${
            unlocked ? 'text-white/60 hover:text-white' : 'animate-pulse text-amber-300'
          }`}
          aria-label={soundLabel}
          title={soundLabel}
        >
          {unlocked && !muted ? <Volume2 className="size-4.5" /> : <VolumeX className="size-4.5" />}
        </button>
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
