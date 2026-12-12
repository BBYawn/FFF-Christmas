import { useMemo, type CSSProperties } from 'react'

export function Snowfall({ count = 45 }: { count?: number }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const size = 2 + Math.random() * 4
        return {
          id: i,
          style: {
            left: `${Math.random() * 100}%`,
            width: size,
            height: size,
            opacity: 0.15 + Math.random() * 0.45,
            filter: size > 4.5 ? 'blur(1px)' : undefined,
            animationDuration: `${10 + Math.random() * 14}s`,
            animationDelay: `${-Math.random() * 24}s`,
            '--drift': `${Math.random() * 80 - 40}px`,
          } as CSSProperties,
        }
      }),
    [count],
  )

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {flakes.map((f) => (
        <span key={f.id} className="snowflake" style={f.style} />
      ))}
    </div>
  )
}
