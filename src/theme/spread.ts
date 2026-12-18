import { theme, type Theme } from '@/ui/theme'
import { createInk } from './ink'

/** how long the ink takes to flood the page, ms */
export const SPREAD_MS = 1700
/** before the browser shows the new look, its clip hides all of it: nothing changes until the ink arrives */
const HIDDEN = 'M0 0Z'

let busy = false
/** the ink is spreading (or about to): a second flip waits for it */
export const spreading = () => busy

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
/** two frames, so the 3D drawings have drawn themselves in the new colours; never longer than 150ms */
const settle = () => Promise.race([new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))), sleep(150)])
/** a page is opening, closing or sliding (pop.ts): the spread waits for it */
const pageMoving = () => {
  const h = document.documentElement
  return h.classList.contains('pop') || h.classList.contains('pop-back') || !!h.dataset.slide
}

/**
 * Switch the theme with the ink: the browser captures the page as it is, the theme switches underneath, and the new
 * look is revealed through the ink's outline as it wells out of `origin` (the knob, where it comes to rest) and
 * floods the page. Under reduced motion it is a short cross-fade; without view transitions, a plain switch.
 */
export async function spreadTheme(next: Theme, origin: [number, number]): Promise<void> {
  if (busy) return
  busy = true
  const html = document.documentElement
  let style: HTMLStyleElement | null = null
  try {
    const start = (document as Document & { startViewTransition?: Document['startViewTransition'] }).startViewTransition?.bind(document)
    if (!start) { theme.set(next); return }
    for (let waited = 0; pageMoving() && waited < 3000; waited += 50) await sleep(50)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const rule = (d: string) => `html.ink::view-transition-new(root){clip-path:path('${d}')}`
    style = document.createElement('style')
    if (!reduced) style.textContent = rule(HIDDEN)
    document.head.appendChild(style)
    html.classList.add(reduced ? 'ink-fade' : 'ink')
    let vt: ViewTransition
    try { vt = start(async () => { theme.set(next); await settle() }) } catch { theme.set(next); return }
    if (!reduced) {
      await vt.ready.catch(() => {})
      const ink = createInk({ origin, width: innerWidth, height: innerHeight })
      const t0 = performance.now(), s = style
      await new Promise<void>((done) => {
        const step = (now: number) => {
          const k = Math.min(1, (now - t0) / SPREAD_MS), f = ink.frame(k, (now - t0) / 1000)
          s.textContent = rule(f.d)
          if (f.full || k >= 1) done(); else requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      })
      vt.skipTransition() // the ink covers everything: the page underneath is the new one already
    }
    await vt.finished.catch(() => {})
  } finally {
    if (theme.get() !== next) theme.set(next)
    html.classList.remove('ink', 'ink-fade')
    style?.remove()
    busy = false
  }
}
