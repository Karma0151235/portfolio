import { MATRIX } from '@/theme/lensMatrix'

/** the Ink theme's paper, which every logo has to read against in dark */
export const INK_PAPER = '#0C0E13'

const rgb = (hex: string) => {
  const h = hex.replace('#', ''), f = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16))
}
const lum = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4) })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** WCAG contrast ratio between two colours */
export function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
const hex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')

/**
 * A brand colour for dark mode: mixed towards white in small steps until it reaches `min` contrast on the paper (4:1, a
 * step above the 3:1 a graphic needs, because the outlines are hairlines), so
 * it keeps its hue and only lightens as far as it must. A colour that already reads comes back unchanged.
 */
export function darkStroke(color: string, bg = INK_PAPER, min = 4): string {
  if (contrast(color, bg) >= min) return color
  const c = rgb(color)
  for (let t = 0.02; t <= 1; t += 0.02) {
    const m = hex(c.map((v) => v + (255 - v) * t))
    if (contrast(m, bg) >= min) return m
  }
  return '#ffffff'
}

/** the light card a 3D logo sits on (white washed with its colour, under the lights) */
export const LIGHT_FACE = '#E8EBF0'
/** a pale brand colour for the light card: mixed towards the ink-black text in small steps until it reads at `min` */
export function lightStroke(color: string, bg = LIGHT_FACE, min = 4.5): string {
  if (contrast(color, bg) >= min) return color
  const c = rgb(color), to = [14, 26, 51]
  for (let t = 0.02; t <= 1; t += 0.02) {
    const m = hex(c.map((v, i) => v + (to[i] - v) * t))
    if (contrast(m, bg) >= min) return m
  }
  return hex(to)
}

/** a colour as the ink recolours it on its way to dark (the fitted matrix the lens uses in Chrome) */
export function lensColor(color: string): string {
  const m = MATRIX.dark.trim().split(/\s+/).map(Number), c = rgb(color).map((v) => v / 255)
  return hex([0, 1, 2].map((r) => Math.max(0, Math.min(1, m[r * 5] * c[0] + m[r * 5 + 1] * c[1] + m[r * 5 + 2] * c[2] + m[r * 5 + 4])) * 255))
}

/**
 * A logo's colour on the dark paper: the ink's own recolouring of it (what the ink shows as it reaches the logo, so
 * nothing shifts as it hands over), lifted to at least 7:1, bright enough for hairline outlines.
 */
export const darkLogo = (color: string) => darkStroke(lensColor(color), INK_PAPER, 7)
