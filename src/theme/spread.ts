import { theme, type Theme } from '@/ui/theme'
import { createInk } from './ink'
import { inkIcon } from './favicon'

/** how long the ink takes to flood the page, ms */
export const SPREAD_MS = 1700

/** scrolled during the spread, the ink covers the rest in this long, ms */
const RUSH_MS = 320

let busy = false
/** the ink is spreading: a second flip waits for it */
export const spreading = () => busy

const OLD = '::view-transition-old(root)'

/** the part of the page the ink has not reached, as a clip-path: the viewport less the ink's outline (even-odd: a hole) */
export const outside = (d: string, w: number, h: number) => `path(evenodd, 'M0 0H${w}V${h}H0Z${d}')`

/**
 * Switch the theme with the ink. The page switches at once, really: every colour, picture, logo and 3D drawing is its
 * new self from the first frame. Over it lies a still of the page as it was a moment ago (the browser's view
 * transition), and the ink is a hole in that still, welling out of `origin` (the knob) and flooding the screen. So
 * wherever the ink is, you see the real new page, live; wherever it is not yet, the page exactly as it was; and when the
 * ink has covered the screen there is nothing left to change. Clicks and scrolling go straight through to the live
 * page. Under reduced motion, or in a browser without view transitions, it simply switches.
 */
export async function spreadTheme(next: Theme, origin: [number, number]): Promise<void> {
  if (busy) return
  const html = document.documentElement
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || typeof document.startViewTransition !== 'function') { theme.set(next); return }
  busy = true
  try {
    html.classList.add('inking')
    const vt = document.startViewTransition(() => theme.set(next))
    try { await vt.ready } catch { return } // skipped (the tab was hidden, another transition): the theme is set
    inkIcon(next, SPREAD_MS)
    const w = innerWidth, h = innerHeight, y0 = scrollY
    const ink = createInk({ origin, width: w, height: h })
    // two equal keyframes: the shape holds as it is (one alone would ease from no clip, flipping only half-way through)
    const hold = (clipPath: string) => [{ clipPath }, { clipPath }]
    const anim = html.animate(hold(outside('', w, h)), { duration: SPREAD_MS * 4, fill: 'forwards', pseudoElement: OLD })
    const t0 = performance.now()
    let rush: [number, number] | null = null
    await new Promise<void>((done) => {
      const step = (now: number) => {
        let k = Math.min(1, (now - t0) / SPREAD_MS)
        // scrolled meanwhile: the still can't scroll with the page, so the ink hurries to cover what is left
        if (!rush && scrollY !== y0) rush = [now, k]
        if (rush) k = Math.max(k, rush[1] + (1 - rush[1]) * Math.min(1, (now - rush[0]) / RUSH_MS))
        const f = ink.frame(k, (now - t0) / 1000)
        if (k >= 1 || f.full) { done(); return }
        ;(anim.effect as KeyframeEffect).setKeyframes(hold(outside(f.d, w, h)))
        requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })
    vt.skipTransition()
    await vt.finished.catch(() => {})
  } finally {
    html.classList.remove('inking')
    busy = false
  }
}
