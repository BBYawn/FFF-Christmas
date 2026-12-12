import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import fffLogo from '../assets/fff.jpg'
import { ColorSwatch } from '../components/ColorSwatch'
import type { Color } from '../lib/types'

interface Props {
  colors: Color[]
  adminName: string
  isAdmin: boolean
}

export function WaitingPage({ colors, adminName, isAdmin }: Props) {
  const remaining = colors.filter((c) => !c.picked).length
  const orbitRadius = 92

  return (
    <div className="flex flex-col items-center py-6 text-center sm:py-10">
      <div className="relative mb-10 grid size-60 place-items-center">
        <motion.div
          className="absolute inset-0"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 24, ease: 'linear' }}
        >
          {colors.map((color, i) => {
            const angle = (i / colors.length) * Math.PI * 2
            return (
              <span
                key={color.id}
                className="absolute top-1/2 left-1/2"
                style={{
                  transform: `translate(-50%, -50%) translate(${Math.cos(angle) * orbitRadius}px, ${Math.sin(angle) * orbitRadius}px)`,
                  opacity: color.picked ? 0.25 : 1,
                }}
              >
                <ColorSwatch hex={color.hex} size={color.picked ? 16 : 24} glow={!color.picked} />
              </span>
            )
          })}
        </motion.div>
        <motion.div
          animate={{ y: [0, -8, 0], rotate: [0, -4, 4, 0] }}
          transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
          className="size-24 overflow-hidden rounded-3xl shadow-2xl shadow-red-500/40 ring-1 ring-white/15"
        >
          <img src={fffLogo} alt="FFF" className="size-full object-cover" />
        </motion.div>
      </div>

      <h2 className="text-3xl font-extrabold sm:text-4xl">
        {isAdmin ? 'Choose the next color' : 'Hang tight…'}
      </h2>
      <p className="mt-2 max-w-md text-white/60">
        {isAdmin
          ? 'Pick a color in the admin panel above to start its picking order.'
          : `Waiting for ${adminName} to choose the next color to pick.`}
      </p>

      <div className="mt-8 w-full max-w-xl">
        <div className="mb-3 text-sm text-white/50">
          {remaining} of {colors.length} colors left
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {colors.map((color) => (
            <span
              key={color.id}
              className={`glass flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 text-sm ${color.picked ? 'opacity-45' : ''}`}
            >
              <ColorSwatch hex={color.hex} size={20} />
              <span className={color.picked ? 'line-through' : ''}>{color.name}</span>
              {color.picked && <Check className="size-3.5 text-green-400" />}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
