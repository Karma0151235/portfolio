import { theme, type Theme } from '@/ui/theme'
import { createInk } from './ink'
import { inkIcon, syncIcon } from './favicon'
import { setInkLive, type Box, type InkLive } from './inkLive'

/** how long the ink takes to flood the page, ms */
export const SPREAD_MS = 1700
/** once the visitor scrolls, how long the ink takes to finish what it has left (their scroll waits for it) */
export const SCROLLED_MS = 200

let busy = false
/** the ink is spreading: a second flip waits for it */
export const spreading = () => busy

const OLD = '::view-transition-old(root)'
/** what moves on the page: the 3D drawings, and the labels and marks that ride on them */
const LIVE = '[data-ink-3d] canvas, canvas[data-stage], [data-ink-live]'

/** the part of the page the ink has not reached, as a clip-path: the viewport less the ink's outline (even-odd: a hole) */
export const outside = (d: string, w: number, h: number) => `path(evenodd, 'M0 0H${w}V${h}H0Z${d}')`

const onScreen = (el: Element) => {
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth
}

/**
 * Switch the theme with the ink. The page switches at once, really, under a still of how it looked a moment ago (the
 * browser's view transition), and the ink is a hole in that still, welling out of `origin` (the knob) and flooding the
 * screen: inside it, the real new page; outside, the page exactly as it was; and when the ink has covered the screen
 * there is nothing left to change.
 *
 * What moves is never held in the still: each 3D drawing, and each label riding on one, is lifted out of it and stays
 * live the whole way. A drawing draws the old theme outside the ink and the new one inside, frame by frame
 * (sketch/inkPass.ts); a label keeps the old theme until the ink reaches it. So nothing stops, and nothing jumps when
 * the ink lets go. Under reduced motion, or without view transitions, it simply switches.
 */
export async function spreadTheme(next: Theme, origin: [number, number]): Promise<void> {
  if (busy) return
  const html = document.documentElement
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || typeof document.startViewTransition !== 'function') { theme.set(next); return }
  busy = true
  // a page transition still on its way out (or its leftover frames, held with fill) would hide or clip the ink's still:
  // clear it first, so the ink plays the same however the visitor got here
  html.classList.remove('pop', 'pop-back')
  for (const a of html.getAnimations?.() ?? []) if ((a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition')) a.cancel()
  // never let a stalled spread (a hidden tab, a skipped transition) lock the switch
  const watchdog = setTimeout(() => { busy = false }, SPREAD_MS * 3)
  const prev = theme.get()
  // the live parts on screen, each lifted out of the still under a name of its own; the labels keep the old theme
  const live = [...document.querySelectorAll<HTMLElement>(LIVE)].filter(onScreen)
  const labels = live.filter((el) => el.tagName !== 'CANVAS')
  live.forEach((el, i) => { el.style.setProperty('view-transition-name', `ink-live-${i}`); el.style.setProperty('view-transition-class', 'ink-live') })
  for (const l of labels) l.dataset.theme = prev
  try {
    html.classList.add('inking')
    const w = innerWidth, h = innerHeight
    const ink = createInk({ origin, width: w, height: h })
    const n = ink.grid.cols * ink.grid.rows, scene = new Uint8Array(n)
    let last = -1, k = 0, t0 = Infinity, clip = ''
    // scrolled while the ink spreads: from when, and how far along the ink was then
    let ts = Infinity, ks = 0
    const L: InkLive = {
      prev, next, scene, grid: ink.grid, gen: 0,
      at(now) {
        if (now === last || t0 === Infinity) return
        last = now
        k = Math.min(1, Math.max(0, (now - t0) / SPREAD_MS))
        if (now > ts) k = Math.max(k, Math.min(1, ks + (1 - ks) * (now - ts) / SCROLLED_MS))
        const f = ink.frame(k, (now - t0) / 1000)
        if (f.full) k = 1
        // the drawings' split: soft across the ink's edge, so it lands where the clip's outline does
        for (let p = 0; p < n; p++) scene[p] = k >= 1 ? 255 : Math.max(0, Math.min(255, Math.round(128 + ink.field[p] * 96)))
        for (const l of labels) {
          if (l.dataset.theme === next) continue
          // a label switches as the ink reaches its middle, not when a droplet grazes a corner
          const b = l.getBoundingClientRect(), x = (b.left + b.right) / 2, y = (b.top + b.bottom) / 2
          if (ink.touches(x, y, x, y)) l.dataset.theme = next
        }
        clip = f.d
        L.gen++
      },
      reaches: (b: Box) => k > 0 && ink.touches(b.left, b.top, b.right, b.bottom),
    }
    setInkLive(L)
    const vt = document.startViewTransition(() => theme.set(next))
    try { await vt.ready } catch { return } // skipped (the tab was hidden, another transition): the theme is set
    inkIcon(next, SPREAD_MS)
    // two equal keyframes: the shape holds as it is (one alone would ease from no clip, flipping only half-way through)
    const still = (clipPath: string) => [{ clipPath }, { clipPath }]
    const anim = html.animate(still(outside('', w, h)), { duration: SPREAD_MS * 4, fill: 'forwards', pseudoElement: OLD })
    // the still is a picture of the page and cannot scroll: if the visitor scrolls, the live page would slide under a
    // picture that stays put, and the two would show out of line. So their first scroll is held back, and the ink finishes
    // what it has left at once; the page scrolls freely again a moment later. (The page settling its own scroll is not
    // the visitor: it does not hurry the ink.)
    const KEYS = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '])
    const hold = (e: Event) => {
      if (e.type === 'keydown') {
        const ke = e as KeyboardEvent, t = ke.target as HTMLElement | null
        if (!KEYS.has(ke.key) || t?.closest?.('input, textarea, select, [contenteditable]')) return
      }
      if (e.cancelable) e.preventDefault()
      if (ts === Infinity) { ts = performance.now(); ks = k }
    }
    const INPUT = ['wheel', 'touchmove', 'keydown'] as const
    for (const t of INPUT) addEventListener(t, hold, { passive: false, capture: true })
    // some browsers (Safari) scroll during a transition without sending the wheel first: the page has already moved under
    // the still, so the ink ends that moment and the real page shows, rather than two out of line for even a frame
    const y0 = scrollY
    let cut = false
    const moved = () => { if (!cut && Math.abs(scrollY - y0) > 0.5) { cut = true; vt.skipTransition() } }
    addEventListener('scroll', moved, { passive: true, capture: true })
    t0 = performance.now()
    try {
      await new Promise<void>((done) => {
        const step = (now: number) => {
          L.at(now)
          if (cut) k = 1
          if (k >= 1) { done(); return }
          ;(anim.effect as KeyframeEffect).setKeyframes(still(outside(clip, w, h)))
          requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      })
    } finally {
      for (const t of INPUT) removeEventListener(t, hold, { capture: true })
      removeEventListener('scroll', moved, { capture: true })
    }
    vt.skipTransition()
    await vt.finished.catch(() => {})
  } finally {
    setInkLive(null)
    for (const el of live) { el.style.removeProperty('view-transition-name'); el.style.removeProperty('view-transition-class') }
    for (const l of labels) delete l.dataset.theme
    html.classList.remove('inking')
    for (const a of html.getAnimations?.() ?? []) if ((a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition')) a.cancel()
    clearTimeout(watchdog)
    busy = false
    // whatever happened on the way (a skipped transition, a page change putting the site's own icon back), end on the right one
    syncIcon(theme.get())
  }
}
