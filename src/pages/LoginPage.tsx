import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Crown, Eye, EyeOff, Gift, Loader2, LockKeyhole } from 'lucide-react'
import { toast } from 'sonner'
import { ColorSwatch } from '../components/ColorSwatch'
import { api } from '../lib/api'
import { accentFor } from '../lib/colors'
import type { Color, PublicUser } from '../lib/types'

interface Props {
  users: PublicUser[]
  colors: Color[]
  onSignedIn: (token: string) => void
}

export function LoginPage({ users, colors, onSignedIn }: Props) {
  const [selected, setSelected] = useState<PublicUser | null>(null)
  const colorById = useMemo(() => new Map(colors.map((c) => [c.id, c])), [colors])
  const goBack = useCallback(() => setSelected(null), [])

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center px-5 py-12">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-10 flex flex-col items-center text-center"
      >
        <div className="mb-4 grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-red-500 to-rose-700 shadow-lg shadow-red-500/30">
          <Gift className="size-8 text-white" />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
          FFF <span className="bg-gradient-to-r from-red-400 via-amber-300 to-green-400 bg-clip-text text-transparent">Christmas</span>
        </h1>
        <p className="mt-2 text-white/60">Bid on gift colors and claim your spot in the picking order.</p>
      </motion.div>

      <AnimatePresence mode="wait">
        {selected ? (
          <PasswordStep
            key="password"
            user={selected}
            color={selected.color_id != null ? colorById.get(selected.color_id) : undefined}
            onBack={goBack}
            onSignedIn={onSignedIn}
          />
        ) : (
          <motion.div
            key="users"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="w-full"
          >
            <h2 className="mb-4 text-center text-sm font-medium uppercase tracking-[0.2em] text-white/50">Who are you?</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {users.map((user, i) => {
                const color = user.color_id != null ? colorById.get(user.color_id) : undefined
                return (
                  <motion.button
                    key={user.id}
                    type="button"
                    onClick={() => setSelected(user)}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.96 }}
                    className="glass group relative flex cursor-pointer flex-col items-center gap-3 rounded-2xl px-3 py-5 transition-colors hover:bg-white/10"
                    style={color ? { boxShadow: `0 10px 30px -18px ${accentFor(color.hex)}` } : undefined}
                  >
                    {user.is_admin && (
                      <Crown className="absolute top-2 right-2 size-4 text-amber-300" aria-label="Admin" />
                    )}
                    {color && <ColorSwatch hex={color.hex} size={44} glow />}
                    <span className="font-semibold">{user.name}</span>
                    {color && <span className="-mt-2 text-xs text-white/50">{color.name}</span>}
                  </motion.button>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

interface PasswordStepProps {
  user: PublicUser
  color: Color | undefined
  onBack: () => void
  onSignedIn: (token: string) => void
}

function PasswordStep({ user, color, onBack, onSignedIn }: PasswordStepProps) {
  const [hasPassword, setHasPassword] = useState<boolean | null>(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    api
      .loginStatus(user.id)
      .then((v) => !cancelled && setHasPassword(v))
      .catch((err: Error) => {
        toast.error(err.message)
        onBack()
      })
    return () => {
      cancelled = true
    }
  }, [user.id, onBack])

  const firstTime = hasPassword === false

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (firstTime) {
      if (password.length < 4) return toast.error('Password must be at least 4 characters.')
      if (password !== confirm) return toast.error("Passwords don't match.")
    }
    setSubmitting(true)
    try {
      const token = firstTime ? await api.setPassword(user.id, password) : await api.login(user.id, password)
      toast.success(firstTime ? `Password saved. Welcome, ${user.name}!` : `Welcome back, ${user.name}!`)
      onSignedIn(token)
    } catch (err) {
      toast.error((err as Error).message)
      setSubmitting(false)
    }
  }

  const accent = color ? accentFor(color.hex) : '#ef4444'

  return (
    <motion.form
      onSubmit={submit}
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -16, scale: 0.98 }}
      className="glass-strong relative w-full max-w-sm overflow-hidden rounded-3xl p-7"
    >
      <div
        className="pointer-events-none absolute -top-24 left-1/2 size-56 -translate-x-1/2 rounded-full opacity-40 blur-3xl"
        style={{ background: accent }}
      />
      <button
        type="button"
        onClick={onBack}
        className="relative mb-5 inline-flex cursor-pointer items-center gap-1.5 text-sm text-white/60 transition-colors hover:text-white"
      >
        <ArrowLeft className="size-4" /> Not you?
      </button>

      <div className="relative mb-6 flex items-center gap-4">
        {color && <ColorSwatch hex={color.hex} size={52} glow />}
        <div>
          <div className="text-2xl font-bold">{user.name}</div>
          <div className="text-sm text-white/60">
            {hasPassword === null ? 'Checking…' : firstTime ? 'First time here, set a password' : 'Enter your password'}
          </div>
        </div>
      </div>

      {hasPassword === null ? (
        <div className="flex justify-center py-8">
          <Loader2 className="size-6 animate-spin text-white/60" />
        </div>
      ) : (
        <div className="relative space-y-3">
          <PasswordField
            value={password}
            onChange={setPassword}
            show={show}
            onToggleShow={() => setShow((s) => !s)}
            placeholder={firstTime ? 'New password' : 'Password'}
            autoComplete={firstTime ? 'new-password' : 'current-password'}
            autoFocus
          />
          {firstTime && (
            <PasswordField
              value={confirm}
              onChange={setConfirm}
              show={show}
              placeholder="Confirm password"
              autoComplete="new-password"
            />
          )}
          <motion.button
            type="submit"
            disabled={submitting || !password}
            whileTap={{ scale: 0.98 }}
            className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 py-3 font-semibold text-white shadow-lg shadow-red-500/25 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? <Loader2 className="size-5 animate-spin" /> : <LockKeyhole className="size-5" />}
            {firstTime ? 'Save password & enter' : 'Log in'}
          </motion.button>
        </div>
      )}
    </motion.form>
  )
}

interface PasswordFieldProps {
  value: string
  onChange: (v: string) => void
  show: boolean
  onToggleShow?: () => void
  placeholder: string
  autoComplete: string
  autoFocus?: boolean
}

function PasswordField({ value, onChange, show, onToggleShow, placeholder, autoComplete, autoFocus }: PasswordFieldProps) {
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 pr-11 text-white placeholder-white/35 outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/10"
      />
      {onToggleShow && (
        <button
          type="button"
          onClick={onToggleShow}
          className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-white/50 hover:text-white"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      )}
    </div>
  )
}
