import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { EyeOff, Loader2, Save, Check } from 'lucide-react'
import { toast } from 'sonner'
import { BudgetMeter } from '../components/BudgetMeter'
import { PointInput } from '../components/PointInput'
import { api } from '../lib/api'
import { accentFor, readableText } from '../lib/colors'
import type { Color, Me, PublicUser } from '../lib/types'

interface Props {
  token: string
  me: Me
  users: PublicUser[]
  colors: Color[]
  budget: number
}

type BidMap = Record<number, number>

export function BiddingPage({ token, me, users, colors, budget }: Props) {
  const [bids, setBids] = useState<BidMap>({})
  const [saved, setSaved] = useState<BidMap>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    api
      .getMyBids(token)
      .then((list) => {
        if (cancelled) return
        const map = Object.fromEntries(list.map((b) => [b.color_id, b.points]))
        setBids(map)
        setSaved(map)
      })
      .catch((err: Error) => toast.error(err.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [token])

  const myColor = colors.find((c) => c.id === me.color_id)
  const otherColors = colors.filter((c) => c.id !== me.color_id)
  const ownerByColor = useMemo(() => new Map(users.map((u) => [u.color_id, u.name])), [users])

  const spent = Object.values(bids).reduce((sum, v) => sum + v, 0)
  const remaining = budget - spent
  const dirty = otherColors.some((c) => (bids[c.id] ?? 0) !== (saved[c.id] ?? 0))

  async function save() {
    setSaving(true)
    try {
      const payload = otherColors.map((c) => ({ color_id: c.id, points: bids[c.id] ?? 0 }))
      await api.saveBids(token, payload)
      setSaved({ ...bids })
      toast.success('Bids saved')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 pb-32">
      {myColor && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl p-6 sm:p-8"
          style={{
            background: `linear-gradient(135deg, ${myColor.hex}, ${myColor.hex}cc 55%, ${myColor.hex}88)`,
            color: readableText(myColor.hex),
            boxShadow: `0 20px 60px -25px ${accentFor(myColor.hex)}`,
          }}
        >
          <div className="pointer-events-none absolute -right-10 -bottom-16 size-56 rounded-full bg-white/15 blur-2xl" />
          <div className="relative text-sm font-medium uppercase tracking-[0.2em] opacity-75">Your color</div>
          <div className="relative mt-1 text-4xl font-extrabold sm:text-5xl">{myColor.name}</div>
          <p className="relative mt-2 max-w-md text-sm opacity-80">
            You can't bid on your own color. Spread up to {budget} points across the others. The more you put on a color,
            the earlier you pick from it.
          </p>
        </motion.section>
      )}

      <div className="flex items-center gap-2 text-sm text-white/50">
        <EyeOff className="size-4" /> Your bids stay secret until picking starts.
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-7 animate-spin text-white/50" />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {otherColors.map((color, i) => (
            <motion.div key={color.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <PointInput
                color={color}
                ownerName={ownerByColor.get(color.id)}
                value={bids[color.id] ?? 0}
                canIncrease={remaining > 0}
                onChange={(value) => setBids((prev) => ({ ...prev, [color.id]: value }))}
              />
            </motion.div>
          ))}
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="glass-strong mx-auto flex max-w-3xl flex-col gap-4 rounded-3xl p-4 shadow-2xl shadow-black/40 sm:flex-row sm:items-center sm:p-5">
          <div className="flex-1">
            <BudgetMeter spent={spent} budget={budget} />
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={save}
            disabled={saving || loading || !dirty || remaining < 0}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-green-500/20 transition-opacity disabled:cursor-not-allowed disabled:opacity-40 sm:min-w-40"
          >
            {saving ? (
              <Loader2 className="size-5 animate-spin" />
            ) : dirty ? (
              <Save className="size-5" />
            ) : (
              <Check className="size-5" />
            )}
            {dirty ? 'Save bids' : 'Saved'}
          </motion.button>
        </div>
      </div>
    </div>
  )
}
