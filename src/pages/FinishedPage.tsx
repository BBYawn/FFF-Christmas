import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { PartyPopper } from 'lucide-react'
import { ColorSwatch } from '../components/ColorSwatch'
import type { Color } from '../lib/types'

interface Props {
  colors: Color[]
  isAdmin: boolean
}

export function FinishedPage({ colors, isAdmin }: Props) {
  const confetti = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        id: i,
        hex: colors[i % Math.max(colors.length, 1)]?.hex ?? '#facc15',
        left: Math.random() * 100,
        delay: Math.random() * 2,
        duration: 3 + Math.random() * 3,
        rotate: Math.random() * 720 - 360,
      })),
    [colors],
  )

  return (
    <div className="relative flex flex-col items-center overflow-hidden py-12 text-center">
      <div className="pointer-events-none absolute inset-0">
        {confetti.map((c) => (
          <motion.span
            key={c.id}
            className="absolute top-0 h-3 w-2 rounded-sm"
            style={{ left: `${c.left}%`, background: c.hex }}
            initial={{ y: -40, opacity: 0, rotate: 0 }}
            animate={{ y: 520, opacity: [0, 1, 1, 0], rotate: c.rotate }}
            transition={{ duration: c.duration, delay: c.delay, repeat: Infinity, ease: 'easeIn' }}
          />
        ))}
      </div>

      <motion.div
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 12 }}
        className="relative mb-6 grid size-24 place-items-center rounded-3xl bg-gradient-to-br from-amber-300 to-orange-500 shadow-2xl shadow-amber-500/40"
      >
        <PartyPopper className="size-12 text-ink-950" />
      </motion.div>
      <h2 className="relative text-4xl font-extrabold sm:text-5xl">All gifts picked!</h2>
      <p className="relative mt-2 text-white/60">
        Merry Christmas, everyone.{isAdmin ? ' Use Reset above to start a new round.' : ''}
      </p>
      <div className="relative mt-8 flex flex-wrap justify-center gap-2">
        {colors.map((color, i) => (
          <motion.span
            key={color.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.05 }}
          >
            <ColorSwatch hex={color.hex} size={36} glow />
          </motion.span>
        ))}
      </div>
    </div>
  )
}
