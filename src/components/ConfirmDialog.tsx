import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'

export interface ConfirmOptions {
  title: string
  body: string
  confirmLabel: string
  tone?: 'danger' | 'primary'
  onConfirm: () => Promise<void> | void
}

interface Props {
  options: ConfirmOptions | null
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmDialog({ options, busy, onCancel, onConfirm }: Props) {
  useEffect(() => {
    if (!options) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [options, busy, onCancel])

  return (
    <AnimatePresence>
      {options && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !busy && onCancel()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-3xl border border-white/10 bg-ink-800 p-6 shadow-2xl"
            initial={{ scale: 0.92, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 8, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold">{options.title}</h3>
            <p className="mt-2 text-white/65">{options.body}</p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="cursor-pointer rounded-xl px-4 py-2.5 font-medium text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={busy}
                className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 font-semibold text-white transition disabled:opacity-60 ${
                  options.tone === 'danger' ? 'bg-red-600 hover:bg-red-500' : 'bg-green-600 hover:bg-green-500'
                }`}
              >
                {busy && <Loader2 className="size-4 animate-spin" />}
                {options.confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
