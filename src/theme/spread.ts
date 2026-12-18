import { theme, type Theme } from '@/ui/theme'
import { createInk } from './ink'
import { inkIcon } from './favicon'

/** how long the ink takes to flood the page, ms */
export const SPREAD_MS = 1700
/** an outline with nothing in it: the lens on its first frame */
const HIDDEN = 'M0 0Z'

/**
 * What the lens does to the page under it: turns one theme's colours into the other's. Fitted to the two palettes
 * (paper, text, ink, red, the 3D card…), so where the ink has reached already looks like the new theme, and the real
 * switch as it covers the page is barely seen.
 */
export const INK_FILTER: Record<Theme, string> = {
  dark: 'invert(1) hue-rotate(182deg) saturate(1.4) brightness(1.06) contrast(0.88)',
  light: 'invert(1) hue-rotate(176deg) saturate(1.1) brightness(1.08) contrast(0.98)',
}

/**
 * The same, exact: a colour matrix fitted to the two palettes by least squares, with an offset, so the dark paper keeps
 * its blue cast (a filter chain can only scale colours, which leaves near-black a warm grey). Rows: R, G, B, A, each
 * "r g b a offset". Chrome takes an SVG filter as a backdrop filter; other browsers use the chain above.
 */
const MATRIX: Record<Theme, string> = {
  dark: '0.1363 -0.666 -0.5153 0 1.0849  -0.6567 0.0945 -0.4158 0 1.0286  -0.7428 -0.4242 0.2662 0 0.9889  0 0 0 1 0',
  light: '0.1821 -0.566 -0.6872 0 1.0787  -0.7246 0.2205 -0.5319 0 1.0603  -0.7725 -0.7338 0.6221 0 1.0107  0 0 0 1 0',
}
const chromium = () => /Google/.test(navigator.vendor) && /Chrome\//.test(navigator.userAgent)
/** the two matrices as SVG filters, put in the page once */
function matrices() {
  if (document.getElementById('ink-dark')) return
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0')
  svg.style.position = 'absolute'
  for (const t of ['dark', 'light'] as const) {
    const f = document.createElementNS(NS, 'filter'), m = document.createElementNS(NS, 'feColorMatrix')
    f.id = `ink-${t}`; f.setAttribute('color-interpolation-filters', 'sRGB')
    m.setAttribute('type', 'matrix'); m.setAttribute('values', MATRIX[t])
    f.appendChild(m); svg.appendChild(f)
  }
  document.body.appendChild(svg)
}
const lens = (t: Theme) => { if (!chromium()) return INK_FILTER[t]; matrices(); return `url(#ink-${t})` }

let busy = false
/** the ink is spreading: a second flip waits for it */
export const spreading = () => busy

const canLens = () => typeof CSS !== 'undefined' && (CSS.supports('backdrop-filter', 'invert(1)') || CSS.supports('-webkit-backdrop-filter', 'invert(1)'))

/**
 * Switch the theme with the ink. A lens over the whole page, shaped like the ink as it wells out of `origin` (the
 * knob) and floods the screen, recolours everything under it as it goes: the page itself carries on underneath,
 * live (it scrolls, clicks, the drawings move), and only the ink moves. Once the ink covers the page the theme
 * really switches, in the same frame as the lens goes. Under reduced motion, or without backdrop filters, it simply
 * switches.
 */
export async function spreadTheme(next: Theme, origin: [number, number]): Promise<void> {
  if (busy) return
  busy = true
  let veil: HTMLDivElement | null = null
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !canLens()) { theme.set(next); return }
    veil = document.createElement('div')
    veil.className = 'ink-veil'
    veil.setAttribute('aria-hidden', 'true')
    veil.style.setProperty('--ink-filter', lens(next))
    veil.style.clipPath = `path('${HIDDEN}')`
    document.body.appendChild(veil)
    inkIcon(next, SPREAD_MS)
    const ink = createInk({ origin, width: innerWidth, height: innerHeight })
    const v = veil, t0 = performance.now()
    await new Promise<void>((done) => {
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / SPREAD_MS), f = ink.frame(k, (now - t0) / 1000)
        v.style.clipPath = `path('${f.d}')`
        if (f.full || k >= 1) done(); else requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })
  } finally {
    if (theme.get() !== next) theme.set(next)
    veil?.remove()
    busy = false
  }
}
