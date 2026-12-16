/**
 * Pages open out of whatever was clicked, and close back into it. A view transition holds a still of the page being
 * left (3D included). Going in, the next page, already rendered, starts as a window the exact shape of the thing
 * clicked (a room's outline on the plan, a pill button with its corners) and that window grows to the full screen.
 * Going back is the mirror. Browsers without view transitions, and readers who ask for less motion, just navigate.
 */
type Push = (href: string, opts?: { scroll?: boolean }) => void
/** where a page grows from: a rectangle with rounded corners (insets from each edge), or an outline (screen points) */
export type Shape = { rect: number[]; radius: number } | { poly: [number, number][] }

let arrived: (() => void)[] = []
let back = false
/** where each page opened from, so closing it can shrink back to the same place */
const opened = new Map<string, { shape: Shape; from: string; y: number }>()
/** each room's outline on screen when the camera is over it, kept by the plan (see Model) */
export const roomShapes = new Map<string, [number, number][]>()

/** called by PopFrame once the next page has committed */
export const landed = () => { arrived.forEach((f) => f()); arrived = [] }
/** the plan asks whether it was reached by a pop-back (it then skips its own paper and climbs out as the page lands) */
export const takeBack = () => { const b = back; back = false; return b }
export const BACK_SHRINK_MS = 380

/** insets of a rectangle from each viewport edge: top, right, bottom, left */
export const insetsOf = (r: { top: number; left: number; right: number; bottom: number }) =>
  [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left].map((v) => Math.max(0, Math.round(v)))
/** an element's rectangle and corner radius, for growing out of it */
export const shapeOf = (el: Element): Shape => ({ rect: insetsOf(el.getBoundingClientRect()), radius: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 4 })

const can = () => typeof document !== 'undefined' && !!document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches
const path = (href: string) => href.split(/[?#]/)[0]
const f1 = (n: number) => n.toFixed(1)

/**
 * A full-screen layer as a window onto itself that exactly covers a shape: scaled (from its top-left corner) so the
 * page covers the shape's bounds, then cut to the shape. Returns the start transform and clip, and the end clip, of
 * the same kind so the browser can morph one into the other.
 */
export function windowAt(shape: Shape, vw = innerWidth, vh = innerHeight) {
  let l: number, t: number, w: number, h: number
  if ('poly' in shape) {
    const xs = shape.poly.map((p) => p[0]), ys = shape.poly.map((p) => p[1])
    l = Math.min(...xs); t = Math.min(...ys); w = Math.max(...xs) - l; h = Math.max(...ys) - t
  } else { const [rt, rr, rb, rl] = shape.rect; l = rl; t = rt; w = vw - rl - rr; h = vh - rt - rb }
  w = Math.max(8, w); h = Math.max(8, h)
  const s = Math.min(1, Math.max(w / vw, h / vh)), ww = w / s, wh = h / s, wl = (vw - ww) / 2
  const tx = l - s * wl, ty = t
  const transform = `translate(${f1(tx)}px, ${f1(ty)}px) scale(${s.toFixed(4)})`
  if (!('poly' in shape)) {
    return { transform, from: `inset(0px ${f1(vw - wl - ww)}px ${f1(vh - wh)}px ${f1(wl)}px round ${f1(shape.radius / s)}px)`, to: 'inset(0px 0px 0px 0px round 0px)' }
  }
  // the outline in the layer's own coordinates, and the same points pushed straight out from its centre to the
  // screen's edge: the outline swells into the full screen, point for point
  const local = shape.poly.map(([x, y]) => [(x - tx) / s, (y - ty) / s])
  const cx = wl + ww / 2, cy = wh / 2
  const edge = local.map(([x, y]) => {
    const dx = x - cx, dy = y - cy
    const k = Math.min(dx > 0 ? (vw - cx) / dx : dx < 0 ? -cx / dx : Infinity, dy > 0 ? (vh - cy) / dy : dy < 0 ? -cy / dy : Infinity)
    return [cx + dx * k, cy + dy * k]
  })
  const poly = (pts: number[][]) => `polygon(${pts.map(([x, y]) => `${f1(x)}px ${f1(y)}px`).join(', ')})`
  return { transform, from: poly(local), to: poly(edge) }
}

function set(shape: Shape) {
  const w = windowAt(shape), html = document.documentElement.style
  html.setProperty('--pop-at', w.transform); html.setProperty('--pop-clip', w.from); html.setProperty('--pop-clip-end', w.to)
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

/** open a page out of a shape */
export function popTo(push: Push, href: string, shape: Shape, ms = 620) {
  if (!can()) { push(href); return }
  opened.set(path(href), { shape, from: location.pathname, y: scrollY })
  set(shape)
  run('pop', ms, () => push(href))
}

/** back up a level: this page shrinks into the shape it opened from (a room into its outline on the plan) */
export function popBack(push: Push, href: string, { toPlan = false, ms = 560 } = {}) {
  if (!can()) { push(href); return }
  const o = opened.get(location.pathname), room = toPlan ? roomShapes.get(location.pathname) : undefined
  set(room ? { poly: room } : o?.shape ?? { rect: [innerHeight * 0.22, innerWidth * 0.3, innerHeight * 0.22, innerWidth * 0.3], radius: 12 })
  back = toPlan
  // returning to the page it was opened from: put that page back where it was scrolled, so the shape is there to land in
  const y = o && path(href) === o.from ? o.y : null
  run('pop-back', ms, () => push(href, y === null ? undefined : { scroll: false }), y === null ? undefined : () => scrollTo(0, y))
}

/** grow an element on this page (a dialog) out of another's shape, or shrink it back (WAAPI, the same motion as pages) */
export function grow(el: HTMLElement, from: Element, { reverse = false, ms = 520 } = {}) {
  if (typeof el.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve()
  const box = el.getBoundingClientRect(), b = from.getBoundingClientRect()
  const r = parseFloat(getComputedStyle(from).borderTopLeftRadius) || 4
  // the same window maths, with the element's own box standing in for the screen
  const w = windowAt({ rect: [b.top - box.top, box.right - b.right, box.bottom - b.bottom, b.left - box.left], radius: r }, box.width, box.height)
  const end = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0
  const frames: Keyframe[] = [
    { transformOrigin: '0 0', transform: w.transform, clipPath: w.from, opacity: 0.6 },
    { transformOrigin: '0 0', transform: 'none', clipPath: `inset(0px round ${end}px)`, opacity: 1 },
  ]
  const a = el.animate(reverse ? frames.reverse() : frames, { duration: ms, easing: reverse ? 'cubic-bezier(.4, 0, .2, 1)' : 'cubic-bezier(.32, .72, 0, 1)', fill: 'both' })
  return a.finished.then(() => { if (!reverse) a.cancel() })
}
