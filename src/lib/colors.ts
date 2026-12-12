function luminance(hex: string): number {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Text color that stays readable on top of the given background. */
export function readableText(hex: string): string {
  return luminance(hex) > 0.45 ? '#0b1020' : '#ffffff'
}

/** Very dark or very light colors need an outline to stand out on the dark theme. */
export function needsOutline(hex: string): boolean {
  const l = luminance(hex)
  return l < 0.04 || l > 0.85
}

/** Accent usable for glows/borders on the dark background (lifts near-black colors). */
export function accentFor(hex: string): string {
  return luminance(hex) < 0.04 ? '#9ca3af' : hex
}

export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0')
  return `#${clean}${a}`
}
