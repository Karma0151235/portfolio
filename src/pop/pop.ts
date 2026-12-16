/**
 * Pages open out of whatever was clicked, and close back into it. A view transition holds a still of the page being
 * left (3D included). Going in, the next page, already rendered, starts as a window the exact shape of the thing
 * clicked (a room's floor, a card, a pill button, with its corners) and that window grows to the full screen. Going
 * back is the mirror. Browsers without view transitions, and readers who ask for less motion, just navigate.
 */
type Push = (href: string, opts?: { scroll?: boolean }) => void
let arrived: (() => void)[] = []
let back = false
/** where each page opened from (and the corner it had), so closing it can shrink back to the same place */
const opened = new Map<string, { rect: number[]; radius: number; from: string; y: number }>()

/** called by PopFrame once the next page has committed */
export const landed = () => { arrived.forEach((f) => f()); arrived = [] }
/** the plan asks whether it was reached by a pop-back (it then skips its own paper and climbs out after the shrink) */
export const takeBack = () => { const b = back; back = false; return b }
export const BACK_SHRINK_MS = 620

/** insets of a rectangle from each viewport edge: top, right, bottom, left */
export const insetsOf = (r: { top: number; left: number; right: number; bottom: number }) =>
  [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left].map((v) => Math.max(0, Math.round(v)))
/** an element's rectangle and corner radius, for popping out of it */
export const shapeOf = (el: Element) => ({ rect: insetsOf(el.getBoundingClientRect()), radius: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 4 })

const can = () => typeof document !== 'undefined' && !!document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches
const path = (href: string) => href.split(/[?#]/)[0]

/**
 * The page as a window onto itself that exactly covers a rectangle: scaled so the page covers it, cut to its shape
 * (the top of the page, centred), corners and all. Transforms are from the top-left corner (see globals.css).
 */
function windowAt(rect: number[], radius: number) {
  const [t, r, b, l] = rect, vw = innerWidth, vh = innerHeight
  const w = Math.max(8, vw - l - r), h = Math.max(8, vh - t - b), s = Math.min(1, Math.max(w / vw, h / vh))
  const ww = w / s, wh = h / s, wl = (vw - ww) / 2
  const html = document.documentElement.style
  html.setProperty('--pop-at', `translate(${l - s * wl}px, ${t}px) scale(${s})`)
  html.setProperty('--pop-clip', `inset(0px ${vw - wl - ww}px ${vh - wh}px ${wl}px round ${radius / s}px)`)
}

function run(cls: string, ms: number, go: () => void, onLand?: () => void) {
  const html = document.documentElement
  html.style.setProperty('--pop-ms', `${ms}ms`)
  html.classList.add(cls)
  const vt = document.startViewTransition(() => new Promise<void>((res) => {
    arrived.push(() => { onLand?.(); res() }); go()
    setTimeout(res, 3000) // never hold the old page longer than this
  }))
  void vt.finished.finally(() => html.classList.remove(cls))
}

/** open a page out of a shape: a room's floor (slower, it's a bigger move) or a link on the page */
export function popTo(push: Push, href: string, rect: number[], radius = 4, ms = 760) {
  if (!can()) { push(href); return }
  opened.set(path(href), { rect, radius, from: location.pathname, y: scrollY })
  windowAt(rect, radius)
  run('pop', ms, () => push(href))
}

/** back up a level: this page shrinks into the shape it opened from, and fades into it */
export function popBack(push: Push, href: string, { toPlan = false, ms = 760 } = {}) {
  if (!can()) { push(href); return }
  const o = opened.get(location.pathname)
  const rect = o?.rect ?? [innerHeight * 0.22, innerWidth * 0.3, innerHeight * 0.22, innerWidth * 0.3]
  windowAt(rect, o?.radius ?? 12)
  back = toPlan
  // returning to the page it was opened from: put that page back where it was scrolled, so the shape is there to land in
  const y = o && path(href) === o.from ? o.y : null
  run('pop-back', ms, () => push(href, y === null ? undefined : { scroll: false }), y === null ? undefined : () => scrollTo(0, y))
}
