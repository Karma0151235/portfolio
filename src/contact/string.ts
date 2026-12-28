/** one pluck of the writing line: when, where along it, and how hard (px) */
export type Pluck = { t: number; x: number; a: number }

const KEEP = 5, DOWN = 8, UP = 4 // it has room below, and the words above

/** add a pluck; only the last few still matter, as the older ones have all but died away */
export const pluck = (was: Pluck[], p: Pluck): Pluck[] => [...was.slice(1 - KEEP), p]

/** how far the string is from rest at x: each pluck is a kink where it was struck, that widens, runs outwards and dies */
export function sway(plucks: Pluck[], t: number, x: number, w: number): number {
  let y = 0
  for (const p of plucks) {
    const s = (t - p.t) / 1000
    if (s < 0) continue
    const wide = 34 + s * 190, d = (x - p.x) / wide
    y += p.a * Math.exp(-s * 5) * Math.cos(s * 50) * Math.exp(-d * d)
  }
  const ends = Math.min(1, x / 24, (w - x) / 24) // tied down at both sides of the sheet
  return Math.max(-UP, Math.min(DOWN, y)) * Math.max(0, ends)
}

/** the string as a path across the sheet, w wide, at rest on y */
export function ring(plucks: Pluck[], t: number, w: number, y: number): string {
  if (!plucks.length) return `M0 ${y.toFixed(1)}H${w}`
  let d = `M0 ${y.toFixed(1)}`
  for (let x = 8; x < w; x += 8) d += `L${x} ${(y + sway(plucks, t, x, w)).toFixed(2)}`
  return `${d}L${w} ${y.toFixed(1)}`
}
