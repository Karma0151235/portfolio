/**
 * Pages open as a pop-up out of whatever was clicked: the browser holds a still of the page being left (3D included),
 * and the next page, already rendered, grows out of the clicked thing's rectangle over it (a view transition).
 * Browsers without view transitions, and readers who ask for less motion, just navigate.
 */
type Push = (href: string) => void
let arrived: (() => void)[] = []

/** called by PopFrame once the next page has committed */
export const landed = () => { arrived.forEach((f) => f()); arrived = [] }

/** insets of a rectangle from each viewport edge: top, right, bottom, left */
export const insetsOf = (r: { top: number; left: number; right: number; bottom: number }) =>
  [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left].map((v) => Math.max(0, Math.round(v)))

export function popTo(push: Push, href: string, rect: number[]) {
  const html = document.documentElement
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { push(href); return }
  const [t, r, b, l] = rect
  html.style.setProperty('--pop', `inset(${t}px ${r}px ${b}px ${l}px round 12px)`)
  html.classList.add('pop')
  const vt = document.startViewTransition(() => new Promise<void>((res) => {
    arrived.push(res); push(href)
    setTimeout(res, 3000) // never hold the old page longer than this
  }))
  void vt.finished.finally(() => html.classList.remove('pop'))
}
