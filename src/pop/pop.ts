/**
 * Pages open as a pop-up out of whatever was clicked, and close back into it. A view transition holds a still of the
 * page being left (3D included). Going in, a small copy of the next page, already rendered, appears over the thing
 * clicked and grows to full screen. Coming back to the plan is the mirror: the page shrinks to the room's size on the
 * plan and fades onto its floor. Browsers without view transitions, and readers who ask for less motion, just navigate.
 */
type Push = (href: string) => void
let arrived: (() => void)[] = []
let back = false
/** where each page opened from, so closing it can shrink back to the same place */
const opened = new Map<string, number[]>()

/** called by PopFrame once the next page has committed */
export const landed = () => { arrived.forEach((f) => f()); arrived = [] }
/** the plan asks whether it was reached by a pop-back (it then skips its own paper and climbs out after the shrink) */
export const takeBack = () => { const b = back; back = false; return b }
export const BACK_SHRINK_MS = 560

/** insets of a rectangle from each viewport edge: top, right, bottom, left */
export const insetsOf = (r: { top: number; left: number; right: number; bottom: number }) =>
  [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left].map((v) => Math.max(0, Math.round(v)))

const can = () => typeof document !== 'undefined' && !!document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches

/** the page scaled down to sit inside a rectangle, centred on it */
function fit(rect: number[]) {
  const [t, r, b, l] = rect, vw = innerWidth, vh = innerHeight
  const w = Math.max(40, vw - l - r), h = Math.max(40, vh - t - b), s = Math.min(w / vw, h / vh)
  const dx = l + w / 2 - vw / 2, dy = t + h / 2 - vh / 2
  return { transform: `translate(${dx}px, ${dy}px) scale(${s})`, small: `translate(${dx}px, ${dy}px) scale(${s * 0.9})`, round: `inset(0 round ${Math.round(12 / s)}px)` }
}

function run(cls: string, push: Push, href: string) {
  const html = document.documentElement
  html.classList.add(cls)
  const vt = document.startViewTransition(() => new Promise<void>((res) => {
    arrived.push(res); push(href)
    setTimeout(res, 3000) // never hold the old page longer than this
  }))
  void vt.finished.finally(() => html.classList.remove(cls))
}

export function popTo(push: Push, href: string, rect: number[]) {
  if (!can()) { push(href); return }
  opened.set(href.split(/[?#]/)[0], rect)
  const f = fit(rect), html = document.documentElement
  html.style.setProperty('--pop-at', f.transform); html.style.setProperty('--pop-small', f.small); html.style.setProperty('--pop-round', f.round)
  run('pop', push, href)
}

/** back to the plan from a room: the page shrinks to where it opened from, then fades onto the room's floor */
export function popBack(push: Push, href: string, from: string) {
  if (!can()) { push(href); return }
  const rect = opened.get(from) ?? [innerHeight * 0.2, innerWidth * 0.3, innerHeight * 0.2, innerWidth * 0.3]
  const f = fit(rect), html = document.documentElement
  html.style.setProperty('--pop-at', f.transform); html.style.setProperty('--pop-round', f.round)
  back = true
  run('pop-back', push, href)
}
