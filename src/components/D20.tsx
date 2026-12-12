import { useEffect, useId, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { readableText } from '../lib/colors'

const ROLL_MS = 1400

const HEX = '50,3 91,26.5 91,73.5 50,97 9,73.5 9,26.5'
const TRI = '50,22 75,65 25,65'
const EDGES: [number, number, number, number][] = [
  [50, 22, 50, 3],
  [50, 22, 9, 26.5],
  [50, 22, 91, 26.5],
  [75, 65, 91, 26.5],
  [75, 65, 91, 73.5],
  [75, 65, 50, 97],
  [25, 65, 9, 26.5],
  [25, 65, 9, 73.5],
  [25, 65, 50, 97],
]

const randomFace = () => 1 + Math.floor(Math.random() * 20)

interface Props {
  /** Final value to show, or null for "not rolled yet". */
  value: number | null
  /** Changes every time a new roll lands; a change triggers the tumble animation. */
  rollKey: number
  color: string
  size?: number
  /** Gentle bobbing while waiting for this die to be rolled. */
  waiting?: boolean
}

export function D20({ value, rollKey, color, size = 88, waiting = false }: Props) {
  const initialKey = useRef(rollKey)
  return (
    <DieBody
      key={rollKey}
      value={value}
      animateRoll={rollKey !== initialKey.current}
      color={color}
      size={size}
      waiting={waiting}
    />
  )
}

interface BodyProps {
  value: number | null
  animateRoll: boolean
  color: string
  size: number
  waiting: boolean
}

function DieBody({ value, animateRoll, color, size, waiting }: BodyProps) {
  const gradientId = useId()
  const [cycling, setCycling] = useState<number | null>(animateRoll ? randomFace() : null)

  useEffect(() => {
    if (!animateRoll) return
    setCycling(randomFace())
    const interval = setInterval(() => setCycling(randomFace()), 70)
    const timeout = setTimeout(() => {
      clearInterval(interval)
      setCycling(null)
    }, ROLL_MS)
    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [animateRoll])

  const rolling = cycling !== null
  const shown = rolling ? cycling : value
  const crit = !rolling && value === 20
  const fumble = !rolling && value === 1
  const textColor = readableText(color)

  return (
    <div className="relative" style={{ width: size, height: size }}>
      {(crit || fumble) && (
        <motion.div
          className="absolute inset-0 rounded-full blur-xl"
          style={{ background: crit ? '#facc15' : '#ef4444' }}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: [0, 0.8, 0.45], scale: [0.6, 1.25, 1.05] }}
          transition={{ duration: 0.8 }}
        />
      )}
      <motion.div
        className="relative size-full"
        initial={animateRoll ? { rotate: -900, scale: 0.4, y: -50 } : false}
        animate={waiting ? { rotate: [0, -6, 6, 0], y: [0, -5, 0] } : { rotate: 0, scale: 1, y: 0 }}
        transition={
          waiting
            ? { repeat: Infinity, duration: 1.8, ease: 'easeInOut' }
            : { duration: ROLL_MS / 1000, ease: [0.16, 0.9, 0.3, 1] }
        }
      >
        <svg viewBox="0 0 100 100" className="size-full drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)]">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="white" stopOpacity="0.45" />
              <stop offset="45%" stopColor="white" stopOpacity="0" />
              <stop offset="100%" stopColor="black" stopOpacity="0.35" />
            </linearGradient>
          </defs>
          <polygon points={HEX} fill={color} stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points={HEX} fill={`url(#${gradientId})`} />
          <polygon points={TRI} fill="rgba(255,255,255,0.12)" stroke="rgba(0,0,0,0.25)" strokeWidth="1" strokeLinejoin="round" />
          {EDGES.map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(0,0,0,0.22)" strokeWidth="1" />
          ))}
          <text
            x="50"
            y="51"
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={shown !== null && shown >= 10 ? 22 : 25}
            fontWeight={800}
            fill={textColor}
            style={{ fontFamily: 'Outfit, sans-serif', fontVariantNumeric: 'tabular-nums' }}
          >
            {shown ?? '?'}
          </text>
        </svg>
      </motion.div>
    </div>
  )
}
