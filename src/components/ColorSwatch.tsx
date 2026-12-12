import { accentFor, needsOutline } from '../lib/colors'

interface Props {
  hex: string
  size?: number
  glow?: boolean
  className?: string
}

export function ColorSwatch({ hex, size = 28, glow = false, className = '' }: Props) {
  return (
    <span
      className={`inline-block shrink-0 rounded-full ${className}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 30% 30%, rgb(255 255 255 / 0.35), transparent 55%), ${hex}`,
        boxShadow: [
          needsOutline(hex) ? 'inset 0 0 0 1.5px rgb(255 255 255 / 0.35)' : 'inset 0 0 0 1px rgb(255 255 255 / 0.15)',
          glow ? `0 0 ${size * 0.8}px ${accentFor(hex)}66` : '',
        ]
          .filter(Boolean)
          .join(', '),
      }}
    />
  )
}
