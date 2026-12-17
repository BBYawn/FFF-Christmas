import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Palette } from 'lucide-react'
import { toast } from 'sonner'
import fffLogo from '../assets/fff.jpg'
import { ColorSwatch } from '../components/ColorSwatch'
import { ConfirmDialog, type ConfirmOptions } from '../components/ConfirmDialog'
import { api } from '../lib/api'
import { accentFor } from '../lib/colors'
import type { Color, GameState, Me, PublicUser } from '../lib/types'

interface Props {
  token: string
  me: Me
  game: GameState
  users: PublicUser[]
  colors: Color[]
}

export function WaitingPage({ token, me, game, users, colors }: Props) {
  const [confirm, setConfirm] = useState<ConfirmOptions | null>(null)
  const [busy, setBusy] = useState(false)

  const remaining = colors.filter((c) => !c.picked).length
  const orbitRadius = 92

  const chooser = users.find((u) => u.id === game.chooser_user_id)
  const isChooser = chooser != null && chooser.id === me.id

  const heading = isChooser ? 'Your turn to choose!' : 'Hang tight…'
  const subtext = isChooser
    ? 'Choose the next color for everyone.'
    : `${chooser?.name ?? 'Someone'} chooses the next color.`

  async function confirmAndStart() {
    if (!confirm) return
    setBusy(true)
    try {
      await confirm.onConfirm()
      setConfirm(null)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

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

      <h2 className={`text-3xl font-extrabold sm:text-4xl ${isChooser ? 'text-amber-200' : ''}`}>{heading}</h2>
      <p className="mt-2 max-w-md text-white/60">{subtext}</p>

      <section
        className={`glass mt-8 w-full max-w-xl rounded-3xl p-4 text-left sm:p-5 ${isChooser ? 'ring-2 ring-amber-300/70' : ''}`}
      >
        <div className="mb-3 flex items-center gap-2">
          <Palette className="size-4 text-white/60" />
          <h3 className="mr-auto text-sm font-semibold uppercase tracking-[0.18em] text-white/60">Next color</h3>
          <span className="text-xs text-white/45">
            {remaining} of {colors.length} left
          </span>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {colors.map((color) => {
            const selectable = (isChooser || me.is_admin) && !color.picked && !busy
            return (
              <motion.button
                key={color.id}
                type="button"
                disabled={!selectable}
                whileHover={selectable ? { y: -2 } : undefined}
                whileTap={selectable ? { scale: 0.96 } : undefined}
                onClick={() =>
                  setConfirm({
                    title: `Start picking ${color.name}?`,
                    body: `Everyone will move to the picking order for ${color.name}.`,
                    confirmLabel: `Start ${color.name}`,
                    onConfirm: () => api.startColor(token, color.id),
                  })
                }
                className={`flex w-[calc(50%_-_0.25rem)] items-center gap-2.5 rounded-xl border px-3 py-3 text-left font-medium transition sm:w-[calc((100%_-_1rem)/3)] ${
                  color.picked
                    ? 'border-white/5 bg-white/[0.02] opacity-40'
                    : selectable
                      ? 'cursor-pointer border-white/10 bg-white/5 hover:bg-white/10'
                      : 'border-white/10 bg-white/5'
                }`}
                style={selectable ? { boxShadow: `0 8px 24px -16px ${accentFor(color.hex)}` } : undefined}
              >
                <ColorSwatch hex={color.hex} size={24} glow={!color.picked} />
                <span className={`flex-1 truncate ${color.picked ? 'line-through' : ''}`}>{color.name}</span>
                {color.picked && <Check className="size-4 text-green-400" />}
              </motion.button>
            )
          })}
        </div>
      </section>

      <ConfirmDialog options={confirm} busy={busy} onCancel={() => setConfirm(null)} onConfirm={confirmAndStart} />
    </div>
  )
}
