import { BufferAttribute, BufferGeometry, DoubleSide, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial } from 'three'
import { INK } from '@/styles/tokens'
import { ROOMS, type RoomId } from './plan'
import { NODES, route, type NodeId } from './walk'
import type { Visit } from '@/visits/visits'

/* ---------- the figure: an architect's scale figure ---------- */

type Pt = [number, number]
/** polylines in a 64 × 160 box, feet at y = 150, head near the top: about eight heads tall */
export type Pose = { head: Pt[]; torso: Pt[]; arms: Pt[][]; legs: Pt[][] }

export function pose(phase: number, kind: 'walk' | 'stand' | 'point'): Pose {
  const w = kind === 'walk' ? Math.sin(phase * Math.PI * 2) : 0
  const bob = kind === 'walk' ? Math.abs(Math.cos(phase * Math.PI * 2)) * 1.2 : 0
  const top = 10 + bob, sh = top + 22, waist = top + 50, hip = top + 66
  const head: Pt[] = []
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2; head.push([32 + Math.cos(a) * 5, top + 8 + Math.sin(a) * 7]) }
  const q = (p0: Pt, p1: Pt, p2: Pt, n = 4): Pt[] => Array.from({ length: n }, (_, k) => {
    const t = (k + 1) / n, u = 1 - t
    return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]
  })
  const L: Pt = [23.5, sh + 4], R: Pt = [40.5, sh + 4]
  const torso: Pt[] = [L, ...q(L, [32, sh - 2.5], R), ...q(R, [38.5, waist - 10], [37, waist], 3), [38.5, hip], [25.5, hip], [27, waist], ...q([27, waist], [25.5, waist - 10], L, 3)]
  const arms: Pt[][] = kind === 'point'
    ? [[[40, sh + 5], [50, sh + 12], [61, sh + 2]], [[24, sh + 5], [22.5, waist - 2], [24, hip - 2]]]
    : [-1, 1].map((d) => { const sx = 32 + d * 8, sw = -d * w * 4; return [[sx, sh + 5], [sx + d + sw * 0.5, waist - 3], [sx + sw, hip - 1]] })
  const legs: Pt[][] = [-1, 1].map((d) => { const st = d * w * 9, hx = 32 + d * 3; return [[hx, hip], [hx + st * 0.45, hip + 40], [hx + st - d * 0.5, 150 - bob]] })
  return { head, torso, arms, legs }
}

/** in the model: 1px ink lines like the building's edges, and a faint tint; it stands upright in its own plane (x, y) */
const SEGS = 40, TRIS = 40
const INK_RGB = [((INK >> 16) & 255) / 255, ((INK >> 8) & 255) / 255, (INK & 255) / 255]
export function figureMesh(): Group {
  const g = new Group()
  const lg = new BufferGeometry()
  lg.setAttribute('position', new BufferAttribute(new Float32Array(SEGS * 6), 3))
  lg.setAttribute('color', new BufferAttribute(new Float32Array(SEGS * 8), 4))
  const lines = new LineSegments(lg, new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))
  const fg = new BufferGeometry(); fg.setAttribute('position', new BufferAttribute(new Float32Array(TRIS * 9), 3))
  const fill = new Mesh(fg, new MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.07, depthWrite: false, side: DoubleSide }))
  lines.frustumCulled = fill.frustumCulled = false
  g.add(fill, lines)
  g.userData = { lg, fg, fill }
  return g
}

/** draw `p` into a figure made by figureMesh, `H` units tall, at `alpha` (lines 0.6 at full) */
export function setPose(g: Group, p: Pose, H: number, alpha: number) {
  const { lg, fg, fill } = g.userData as { lg: BufferGeometry; fg: BufferGeometry; fill: Mesh }
  const k = H / 140, X = (x: number) => (x - 32) * k, Y = (y: number) => (150 - y) * k
  const pos = lg.attributes.position.array as Float32Array, col = lg.attributes.color.array as Float32Array
  const a = 0.6 * alpha
  let i = 0
  const seg = (m: Pt, n: Pt, am = 1, an = 1) => {
    if (i >= SEGS) return
    pos.set([X(m[0]), Y(m[1]), 0, X(n[0]), Y(n[1]), 0], i * 6)
    col.set([...INK_RGB, am * a, ...INK_RGB, an * a], i * 8); i++
  }
  const poly = (pts: Pt[], close = false, fade = false) => {
    for (let j = 1; j < pts.length; j++) seg(pts[j - 1], pts[j], fade ? 1 - (j - 1) * 0.45 : 1, fade ? 1 - j * 0.45 : 1)
    if (close) seg(pts[pts.length - 1], pts[0])
  }
  poly(p.head); poly(p.torso, true); p.arms.forEach((x) => poly(x)); p.legs.forEach((x) => poly(x, false, true)) // legs fade before the feet
  while (i < SEGS) seg([32, 150], [32, 150], 0, 0)
  lg.attributes.position.needsUpdate = true; lg.attributes.color.needsUpdate = true
  const f = fg.attributes.position.array as Float32Array
  let n = 0
  const fan = (pts: Pt[]) => {
    const cx = pts.reduce((s, q) => s + q[0], 0) / pts.length, cy = pts.reduce((s, q) => s + q[1], 0) / pts.length
    for (let j = 0; j < pts.length && n < TRIS; j++) { const m = pts[j], o = pts[(j + 1) % pts.length]; f.set([X(cx), Y(cy), 0, X(m[0]), Y(m[1]), 0, X(o[0]), Y(o[1]), 0], n * 9); n++ }
  }
  fan(p.head.slice(0, -1)); fan(p.torso)
  fg.attributes.position.needsUpdate = true; fg.setDrawRange(0, n * 3)
  ;(fill.material as MeshBasicMaterial).opacity = 0.07 * alpha
}

/* ---------- the walk ---------- */

export const FIGURE_H = 3.4
const SPEED = 1.2 // plan units a second: a slow museum pace
const STRIDE = 1.6 // ground covered by one full stride (two steps)

/** one visitor re-walking their route: in at the west door, a pause in each room they opened, out, and round again */
export class Walker {
  readonly path: NodeId[]
  readonly stops: Set<number>
  state: 'walking' | 'paused' | 'outside' = 'walking'
  phase = 0
  private i = 0
  private t = 0
  private timer = 0
  private readonly still: boolean
  private readonly off: Pt

  constructor(readonly visit: Visit, private rng: () => number = Math.random, opts: { startOutside?: boolean; still?: boolean } = {}) {
    const r = route(visit.rooms)
    this.path = r.path; this.stops = new Set(r.stops)
    // walk a little to one side of the line, so two visitors on the same route don't walk inside each other
    this.off = [(rng() - 0.5) * 1.4, (rng() - 0.5) * 1.4]
    this.still = !!opts.still
    if (this.still) { this.i = r.stops[0]; this.t = 0; this.state = 'paused' }
    else if (opts.startOutside) { this.state = 'outside'; this.timer = rng() * 6 }
    else { this.i = 1 + Math.floor(rng() * (this.path.length - 3)); this.t = rng() }
  }

  update(dt: number) {
    if (this.still) return
    if (this.state !== 'walking') {
      this.timer -= dt
      if (this.timer > 0) return
      if (this.state === 'outside') { this.i = 0; this.t = 0 }
      this.state = 'walking'
    }
    let left = SPEED * dt
    while (left > 0) {
      const [x1, y1] = NODES[this.path[this.i]], [x2, y2] = NODES[this.path[this.i + 1]]
      const len = Math.hypot(x2 - x1, y2 - y1) || 1e-6, rest = (1 - this.t) * len
      if (left < rest) { this.t += left / len; this.phase = (this.phase + left / STRIDE) % 1; return }
      this.phase = (this.phase + rest / STRIDE) % 1
      left -= rest; this.i++; this.t = 0
      if (this.i >= this.path.length - 1) { this.state = 'outside'; this.timer = 4 + this.rng() * 6; this.i = this.path.length - 1; return }
      if (this.stops.has(this.i)) { this.state = 'paused'; this.timer = 2 + this.rng() * 3; return }
    }
  }

  /** where it is, in plan units */
  get position(): Pt {
    const a = NODES[this.path[this.i]], b = NODES[this.path[Math.min(this.i + 1, this.path.length - 1)]]
    return [a[0] + (b[0] - a[0]) * this.t + this.off[0], a[1] + (b[1] - a[1]) * this.t + this.off[1]]
  }

  /** 0 outside, fading in through the west door and out again */
  get alpha(): number {
    if (this.state === 'outside') return 0
    if (this.i === 0) return this.t
    if (this.i === this.path.length - 2) return 1 - this.t
    return 1
  }
}

/* ---------- the label ---------- */

/** "today · 9:30 am", "yesterday · 2:14 pm", or "Tue 1 Dec · 8:05 pm", in the viewer's time zone */
export function formatVisit(t: number, now: number, tz?: string): string {
  const day = (ms: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(ms).map((x) => [x.type, x.value]))
    return Date.UTC(+p.year, +p.month - 1, +p.day) / 864e5
  }
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(t).replace(/\s/g, ' ').toLowerCase()
  const diff = day(now) - day(t)
  const when = diff === 0 ? 'today' : diff === 1 ? 'yesterday'
    : new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short' }).format(t).replace(',', '')
  return `${when} · ${time}`
}

/** the rooms a visitor walked, by name (never the hidden one) */
export function routeLine(rooms: RoomId[]): string {
  const names = rooms.filter((r, i) => r !== 'repository' && r !== rooms[i - 1]).map((r) => ROOMS.find((x) => x.id === r)!.label)
  return names.length ? names.join(' → ') : 'Looked at the plan'
}
