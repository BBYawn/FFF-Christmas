import { motion } from 'framer-motion'

interface Props {
  spent: number
  budget: number
}

export function BudgetMeter({ spent, budget }: Props) {
  const remaining = budget - spent
  const over = remaining < 0
  const pct = Math.min(100, (spent / budget) * 100)

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-sm text-white/60">Points remaining</span>
        <span className={`text-2xl font-extrabold tabular-nums ${over ? 'text-red-400' : 'text-white'}`}>
          <motion.span key={remaining} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block">
            {remaining}
          </motion.span>
          <span className="text-base font-medium text-white/40"> / {budget}</span>
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
        <motion.div
          className={`h-full rounded-full ${over ? 'bg-red-500' : 'bg-gradient-to-r from-green-400 via-amber-300 to-red-400'}`}
          animate={{ width: `${pct}%` }}
          transition={{ type: 'spring', stiffness: 200, damping: 26 }}
        />
      </div>
      {over && <p className="mt-2 text-sm text-red-400">You're {-remaining} over budget. Take some points off to save.</p>}
    </div>
  )
}
