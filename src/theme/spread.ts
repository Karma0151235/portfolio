import { theme, type Theme } from '@/ui/theme'
import { createInk } from './ink'
import { overDrawings, paintMasks, type Box } from './inkMap'
import { setInkLive, type InkLive } from './inkLive'
import { inkIcon } from './favicon'
import { MATRIX } from './lensMatrix'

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

/** the same, exact, in Chrome: the fitted colour matrix (theme/lensMatrix.ts) as an SVG filter */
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

/** what switches whole the moment the ink touches it: pictures, and anything marked (logos, the record) */
const PIECES = 'img, video, [data-ink-piece]'
/** the 3D drawings: each renders both themes and splits them along the ink */
const DRAWINGS = '[data-ink-3d]'
/** the page's own elements over the drawings are looked for again a band of rows a frame, this many bands round */
const BANDS = 8

const boxOf = (el: Element): Box | null => {
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth ? r : null
}

/**
 * A lens just beneath a drawing's canvas, over the whole viewport: it recolours the page that shows through the
 * drawing (its paper, the sky), while the drawing itself renders the new theme on top. A static canvas is lifted into
 * the positioned layer (`lifted`) so it still paints after the lens.
 */
function beneath(cv: HTMLCanvasElement, filter: string, lifted: HTMLCanvasElement[]) {
  const u = document.createElement('div')
  u.className = 'ink-under'
  u.setAttribute('aria-hidden', 'true')
  u.style.setProperty('--ink-filter', filter)
  u.style.clipPath = `path('${HIDDEN}')`
  const z = getComputedStyle(cv).zIndex
  if (z && z !== 'auto') u.style.zIndex = z
  if (getComputedStyle(cv).position === 'static') { cv.style.position = 'relative'; lifted.push(cv) }
  cv.before(u)
  // inside a transformed parent a fixed box is placed by that parent: move it back onto the viewport
  const r = u.getBoundingClientRect()
  if (r.left || r.top) u.style.translate = `${-r.left}px ${-r.top}px`
  return u
}

/**
 * Switch the theme with the ink. A lens over the whole page, shaped like the ink as it wells out of `origin` (the
 * knob) and floods the screen, recolours everything under it as it goes: the page itself carries on underneath,
 * live (it scrolls, clicks, the drawings move), and only the ink moves. Where the lens can't be exact, the real thing
 * switches as the ink reaches it: a picture or a logo switches whole the moment the ink touches it, and a 3D drawing
 * renders the new theme inside the ink and the old one outside. Once the ink covers the page the theme really
 * switches, in the same frame as the lens goes. Under reduced motion, or without backdrop filters, it simply switches.
 */
export async function spreadTheme(next: Theme, origin: [number, number]): Promise<void> {
  if (busy) return
  busy = true
  let veil: HTMLDivElement | null = null
  const switched: HTMLElement[] = []
  // the lenses beneath the drawings, and the canvases moved into the positioned layer to paint after them
  const unders = new Map<HTMLCanvasElement, HTMLDivElement>(), lifted: HTMLCanvasElement[] = []
  const html = document.documentElement
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !canLens()) { theme.set(next); return }
    veil = document.createElement('div')
    veil.className = 'ink-veil'
    veil.setAttribute('aria-hidden', 'true')
    veil.style.setProperty('--ink-filter', lens(next))
    veil.style.clipPath = `path('${HIDDEN}')`
    document.body.appendChild(veil)
    html.classList.add('inking')
    inkIcon(next, SPREAD_MS)
    const ink = createInk({ origin, width: innerWidth, height: innerHeight })
    const v = veil, t0 = performance.now(), prev = theme.get()
    const n = ink.grid.cols * ink.grid.rows, masks = { veil: new Uint8Array(n), scene: new Uint8Array(n), under: new Uint8Array(n) }
    let pieces: HTMLElement[] = [], drawings: Element[] = [], frames = 0, last = -1, k = 0
    const over = new Set<Element>()
    // the first look takes in the whole screen; after it, a band of rows a frame keeps up with scrolling and new parts
    const find = (band: number) => {
      if (band === 0) { pieces = [...document.querySelectorAll<HTMLElement>(PIECES)]; drawings = [...document.querySelectorAll(DRAWINGS)].filter((d) => boxOf(d)) }
      if (drawings.length) for (const e of overDrawings(drawings, frames ? { of: BANDS, k: band } : undefined)) over.add(e)
      for (const e of over) if (!e.isConnected) over.delete(e)
      for (const d of drawings) {
        const cv = d.querySelector('canvas') ?? document.querySelector<HTMLCanvasElement>('canvas[data-stage]')
        if (cv && !unders.has(cv)) unders.set(cv, beneath(cv, lens(next), lifted))
      }
    }
    // which pieces the ink has reached, and the masks that follow from them; asked for once the field is up to date
    const mask = () => {
      for (const p of pieces) {
        if (p.dataset.theme === next) continue
        const b = boxOf(p)
        if (b && ink.touches(b.left, b.top, b.right, b.bottom)) { p.dataset.theme = next; switched.push(p) }
      }
      const boxes = (els: Element[]) => els.map(boxOf).filter((b): b is DOMRect => !!b)
      // the last frame (all inked): the drawings go wholly new, under the page's text too, as the lens goes this frame
      if (k >= 1 || ink.field.every((x) => x >= 0)) k = 1
      // a switched piece shows its real self over the drawing, so it no longer counts as page text taking the lens
      const lensed = k >= 1 ? [] : [...over].filter((e) => e.closest('[data-theme]') === html || !e.closest('[data-theme]'))
      return paintMasks(ink.grid, ink.field, boxes(drawings), boxes(lensed), boxes(switched), masks).veil
    }
    const L: InkLive = {
      prev, next, scene: masks.scene, grid: ink.grid, gen: 0,
      at(now) {
        if (now === last) return
        last = now
        find(frames % BANDS); frames++
        k = Math.min(1, Math.max(0, (now - t0) / SPREAD_MS))
        const f = ink.frame(k, (now - t0) / 1000, mask)
        v.style.clipPath = `path('${f.d}')`
        if (unders.size) { const d = `path('${ink.within(masks.under)}')`; for (const u of unders.values()) u.style.clipPath = d }
        L.gen++
      },
      reaches: (b) => ink.touches(b.left, b.top, b.right, b.bottom),
    }
    setInkLive(L)
    await new Promise<void>((done) => {
      const step = (now: number) => {
        L.at(now)
        if (k >= 1) done(); else requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })
  } finally {
    // everything hands over in one go: the page's theme, the pieces back to following it, the lens gone
    setInkLive(null)
    if (theme.get() !== next) theme.set(next)
    for (const p of switched) delete p.dataset.theme
    html.classList.remove('inking')
    veil?.remove()
    for (const u of unders.values()) u.remove()
    for (const cv of lifted) cv.style.position = ''
    busy = false
  }
}
