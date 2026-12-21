/**
 * Pages open out of whatever was clicked, and close back into it. A view transition holds a still of the page being
 * left (3D included). Going in, the next page, already rendered, starts as a window the exact shape of the thing
 * clicked (a room's outline on the plan, a pill button with its corners) and that window grows to the full screen.
 * Going back is the mirror. Browsers without view transitions, and readers who ask for less motion, just navigate.
 */
import { ROOMS, roomBBox } from '@/home/plan'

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
export const BACK_SHRINK_MS = 280

/** insets of a rectangle from each viewport edge: top, right, bottom, left */
export const insetsOf = (r: { top: number; left: number; right: number; bottom: number }) =>
  [r.top, innerWidth - r.right, innerHeight - r.bottom, r.left].map((v) => Math.max(0, Math.round(v)))
/** an element's rectangle and corner radius, for growing out of it */
export const shapeOf = (el: Element): Shape => ({ rect: insetsOf(el.getBoundingClientRect()), radius: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 4 })

const can = () => typeof document !== 'undefined' && !!document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches
const path = (href: string) => href.split(/[?#]/)[0]
const f1 = (n: number) => n.toFixed(1)

/** the shape's bounds as a box: left, top, width, height, corner radius */
function boxOf(shape: Shape, vw: number, vh: number) {
  if ('poly' in shape) {
    const xs = shape.poly.map((p) => p[0]), ys = shape.poly.map((p) => p[1])
    const l = Math.min(...xs), t = Math.min(...ys)
    return { l, t, w: Math.max(8, Math.max(...xs) - l), h: Math.max(8, Math.max(...ys) - t), r: 8 }
  }
  const [t, r, b, l] = shape.rect
  return { l, t, w: Math.max(8, vw - l - r), h: Math.max(8, vh - t - b), r: shape.radius }
}
/** fast away, long soft settle: the curve the whole motion rides on */
const ease = (x: number) => 1 - Math.pow(1 - x, 3.2)

/**
 * The frames of one solid box growing from a shape to the whole layer (vw × vh), like dragging a box larger: its edges
 * travel straight from the shape's edges to the layer's on one curve, its corners flatten as it goes, and the page
 * inside scales up with it (macOS opening a window). Each frame is computed outright, so the box and the page never
 * drift apart: there is one expansion, with nothing folding out at the end.
 */
export function boxFrames(shape: Shape, vw = innerWidth, vh = innerHeight, n = 28, shrink = false): Keyframe[] {
  const a = boxOf(shape, vw, vh), s0 = Math.min(1, Math.max(a.w / vw, a.h / vh))
  return Array.from({ length: n + 1 }, (_, i) => {
    // growing: p runs 0 → 1 on the curve; shrinking: 1 → 0 on the same curve, so it leaves at once and settles in
    const p = shrink ? 1 - ease(i / n) : ease(i / n), L = (x: number, y: number) => x + (y - x) * p
    const l = L(a.l, 0), t = L(a.t, 0), w = L(a.w, vw), h = L(a.h, vh), r = L(a.r, 0)
    // the page's scale: from covering the shape to full size, never so small the page can't fill the box
    const s = Math.min(1, Math.max(L(s0, 1), w / vw, h / vh))
    const ww = w / s, wh = h / s, wl = (vw - ww) / 2
    return {
      transformOrigin: '0 0',
      transform: `translate(${f1(l - s * wl)}px, ${f1(t)}px) scale(${s.toFixed(4)})`,
      clipPath: `inset(0px ${f1(Math.max(0, vw - wl - ww))}px ${f1(Math.max(0, vh - wh))}px ${f1(wl)}px round ${f1(r / s)}px)`,
    }
  })
}

function run(cls: string, ms: number, go: () => void, motion: { pseudo: string; frames: Keyframe[] } | null, onLand?: () => void) {
  const html = document.documentElement
  html.style.setProperty('--pop-ms', `${ms}ms`)
  html.classList.add(cls)
  const vt = document.startViewTransition(() => new Promise<void>((res) => {
    arrived.push(() => { onLand?.(); res() }); go()
    setTimeout(res, 3000) // never hold the old page longer than this
  }))
  let a: Animation | undefined
  if (motion) vt.ready.then(() => { a = html.animate(motion.frames, { duration: ms, easing: 'linear', fill: 'both', pseudoElement: motion.pseudo }) }).catch(() => {})
  // its frames are held with fill: let them go with the transition, or the next one (the dark-mode ink) inherits them
  void vt.finished.finally(() => { html.classList.remove(cls); a?.cancel() })
}

/**
 * Where a room sits on the plan when the camera is over it (straight down, the room fitted with the same margin the
 * plan uses): known from the room's size alone, so the way back lands right however the room was reached.
 */
function roomOnPlan(href: string): Shape | null {
  const r = ROOMS.find((x) => x.href === href)
  if (!r) return null
  const [, , bw, bh] = roomBBox(r), vw = innerWidth, vh = innerHeight
  const k = Math.min(vw / (bw * 1.08), vh / (bh * 1.08)), w = bw * k, h = bh * k
  return { rect: [(vh - h) / 2, (vw - w) / 2, (vh - h) / 2, (vw - w) / 2], radius: 8 }
}

/** open a page out of a shape */
export function popTo(push: Push, href: string, shape: Shape, ms = 560) {
  if (!can()) { push(href); return }
  opened.set(path(href), { shape, from: location.pathname, y: scrollY })
  // the browser can take a frame or two to draw the new page into its snapshot, and shows black until it has: the window
  // stays clear for those first frames (the thing clicked still showing through), then comes up
  const frames = boxFrames(shape).map((f, i, all) => ({ ...f, opacity: Math.min(1, Math.max(0, (i / (all.length - 1) - 0.17) / 0.1)) }))
  run('pop', ms, () => push(href), { pseudo: '::view-transition-new(root)', frames })
}

/** back up a level: this page shrinks into the shape it opened from (a room into its place on the plan) */
export function popBack(push: Push, href: string, { toPlan = false, ms = 460 } = {}) {
  if (!can()) { push(href); return }
  const o = opened.get(location.pathname)
  const shape: Shape = (toPlan && roomOnPlan(location.pathname)) || (o?.shape ?? { rect: [innerHeight * 0.22, innerWidth * 0.3, innerHeight * 0.22, innerWidth * 0.3], radius: 12 })
  // the opening, mirrored; the page lets go in the last few frames, already in its place
  // the page dissolves into the room over the second half, so it is never seen sitting still in its place
  const frames = boxFrames(shape, innerWidth, innerHeight, 28, true).map((f, i, all) => { const x = i / (all.length - 1); return { ...f, opacity: x < 0.45 ? 1 : Math.max(0, 1 - (x - 0.45) / 0.5) } })
  back = toPlan
  // returning to the page it was opened from: put that page back where it was scrolled, so the shape is there to land in
  const y = o && path(href) === o.from ? o.y : null
  run('pop-back', ms, () => push(href, y === null ? undefined : { scroll: false }), { pseudo: '::view-transition-old(root)', frames }, y === null ? undefined : () => scrollTo(0, y))
}

/**
 * Step sideways through a sequence (a story's previous and next): the page slides away the way the reader is going and
 * the next one follows it in, like turning a page. It moves the live page (no snapshots), so nothing can be caught
 * half-drawn; the motion is CSS (globals.css, html[data-slide]), with blank paper for the moment between the two.
 */
/** how long the next page waits unseen before it slides in */
const HOLD_MS = 0

export function slideTo(push: Push, href: string, dir: 'next' | 'prev', out = 170) {
  if (typeof document === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) { push(href); return }
  const html = document.documentElement, done = () => { if (html.dataset.slide?.endsWith(dir)) delete html.dataset.slide }
  html.dataset.slide = `out-${dir}`
  setTimeout(() => {
    // the next page has committed: it starts unseen, and slides in from the next task
    arrived.push(() => {
      html.dataset.slide = `hold-${dir}`
      setTimeout(() => { html.dataset.slide = `in-${dir}`; setTimeout(done, 600) }, HOLD_MS)
    })
    push(href)
    setTimeout(() => { if (html.dataset.slide === `out-${dir}`) done() }, 2500) // never leave the page hidden
  }, out)
}

/** grow an element on this page (a dialog) out of another's shape, or shrink it back: the same solid box as pages */
export function grow(el: HTMLElement, from: Element, { reverse = false, ms = 480 } = {}) {
  if (typeof el.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve()
  const box = el.getBoundingClientRect(), b = from.getBoundingClientRect()
  const r = parseFloat(getComputedStyle(from).borderTopLeftRadius) || 4
  const frames = boxFrames({ rect: [b.top - box.top, box.right - b.right, box.bottom - b.bottom, b.left - box.left], radius: r }, box.width, box.height)
  const back = reverse ? boxFrames({ rect: [b.top - box.top, box.right - b.right, box.bottom - b.bottom, b.left - box.left], radius: r }, box.width, box.height, 28, true) : null
  // shrinking, it fades as it goes, so it settles into its place instead of vanishing there
  const fading = back?.map((f, k, all) => { const x = k / (all.length - 1); return { ...f, opacity: x < 0.3 ? 1 : Math.max(0, 1 - (x - 0.3) / 0.6) } })
  const a = el.animate(fading ?? frames, { duration: ms, easing: 'linear', fill: 'both' })
  return a.finished.then(() => { if (!reverse) a.cancel() })
}
