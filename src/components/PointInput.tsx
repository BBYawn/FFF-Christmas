import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Minus, Plus } from 'lucide-react'
import { ColorSwatch } from './ColorSwatch'
import { accentFor, withAlpha } from '../lib/colors'
import type { Color } from '../lib/types'

interface Props {
  color: Color
  ownerName?: string
  value: number
  canIncrease: boolean
  onChange: (value: number) => void
}

export function PointInput({ color, ownerName, value, canIncrease, onChange }: Props) {
  const accent = accentFor(color.hex)
  const active = value > 0

  return (
    <motion.div
      layout
      className="glass relative flex items-center gap-3 overflow-hidden rounded-2xl p-3 pr-2 transition-colors sm:p-4 sm:pr-3"
      style={active ? { borderColor: withAlpha(accent, 0.55), background: withAlpha(accent, 0.08) } : undefined}
    >
      <ColorSwatch hex={color.hex} size={40} glow={active} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold">{color.name}</div>
        {ownerName && <div className="truncate text-xs text-white/50">{ownerName}'s color</div>}
      </div>
      <div className="flex items-center gap-1">
        <StepButton label={`Remove a point from ${color.name}`} disabled={value <= 0} onClick={() => onChange(value - 1)}>
          <Minus className="size-4" />
        </StepButton>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          value={value === 0 ? '' : value}
          placeholder="0"
          onChange={(e) => {
            const n = Math.floor(Number(e.target.value))
            onChange(Number.isFinite(n) && n > 0 ? n : 0)
          }}
          onFocus={(e) => e.target.select()}
          aria-label={`Points for ${color.name}`}
          className="w-14 rounded-lg border border-white/10 bg-black/30 py-2 text-center text-lg font-bold tabular-nums text-white placeholder-white/30 outline-none transition focus:border-white/30"
        />
        <StepButton label={`Add a point to ${color.name}`} disabled={!canIncrease} onClick={() => onChange(value + 1)}>
          <Plus className="size-4" />
        </StepButton>
      </div>
    </motion.div>
  )
}

function StepButton({
  children,
  label,
  disabled,
  onClick,
}: {
  children: ReactNode
  label: string
  disabled: boolean
  onClick: () => void
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.85 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="grid size-9 cursor-pointer place-items-center rounded-lg bg-white/5 text-white/80 transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-30"
    >
      {children}
    </motion.button>
  )
}
