import { BufferGeometry, ExtrudeGeometry, Matrix4, Shape, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { EDGES, NODES } from './walk'

/**
 * Arched doorways: wherever a route through the building crosses a wall, the wall gets a round-headed opening.
 * Walls that have one are built side by side as straight runs (an elevation with the arches cut out of it,
 * extruded to the wall's thickness) instead of one extruded outline.
 */
type P = [number, number]
/** a straight wall: its outer face runs a → b (plan units); `inward` points into the room; a → b is ordered so the elevation extrudes inward */
export type WallEdge = { a: P; b: P; inward: P; th: number; h: number }
export type Opening = { at: number; width: number; head: number }

export const ARCH_W = 3.2
/** the crown's height: proportioned on tall walls, as high as the wall allows on low ones */
export const archHead = (h: number) => Math.min(5.5, h - 0.8)

export const routeSegments = (): [P, P][] => EDGES.map(([a, b]) => [NODES[a] as P, NODES[b] as P])

/** order a → b so that (dir × up) points inward: then the elevation's extrusion goes into the wall */
function edge(p: P, q: P, inward: P, th: number, h: number): WallEdge {
  const dx = q[0] - p[0], dz = q[1] - p[1]
  return -dz * inward[0] + dx * inward[1] > 0 ? { a: p, b: q, inward, th, h } : { a: q, b: p, inward, th, h }
}

/**
 * The straight walls of a rectangular room: the long runs (north and south) full length, the ends (west and
 * east) between them, so nothing overlaps. An apse room has no east wall: its apse is `apseBand`.
 */
export function rectWalls([x, y, w, d]: [number, number, number, number], th: number, h: number, apse = false): WallEdge[] {
  const out = [
    edge([x, y], [x + w, y], [0, 1], th, h),
    edge([x, y + d], [x + w, y + d], [0, -1], th, h),
    edge([x, y + th], [x, y + d - th], [1, 0], th, h),
  ]
  if (!apse) out.push(edge([x + w, y + th], [x + w, y + d - th], [-1, 0], th, h))
  return out
}

/** where the routes cross this wall's outer face, as distances from `a` */
export function openings(wall: WallEdge, segs: [P, P][]): Opening[] {
  const [ax, ay] = wall.a, ex = wall.b[0] - ax, ey = wall.b[1] - ay, L = Math.hypot(ex, ey)
  const out: Opening[] = []
  for (const [p, q] of segs) {
    const rx = q[0] - p[0], ry = q[1] - p[1], den = rx * ey - ry * ex
    if (Math.abs(den) < 1e-9) continue // parallel
    const s = ((ax - p[0]) * ey - (ay - p[1]) * ex) / den // along the route
    const u = ((ax - p[0]) * ry - (ay - p[1]) * rx) / den // along the wall, 0..1
    if (s <= 0 || s >= 1 || u <= 0 || u >= 1) continue
    out.push({ at: u * L, width: ARCH_W, head: archHead(wall.h) })
  }
  return out.sort((m, n) => m.at - n.at)
}

/** the wall as model geometry (x − 50, up, y − 38), with its doorways cut out */
export function wallGeometry(wall: WallEdge, ops: Opening[]): BufferGeometry {
  const L = Math.hypot(wall.b[0] - wall.a[0], wall.b[1] - wall.a[1])
  const s = new Shape()
  s.moveTo(0, 0)
  for (const o of ops) {
    const r = o.width / 2, spring = o.head - r
    s.lineTo(o.at - r, 0); s.lineTo(o.at - r, spring)
    s.absarc(o.at, spring, r, Math.PI, 0, true)
    s.lineTo(o.at + r, 0)
  }
  s.lineTo(L, 0); s.lineTo(L, wall.h); s.lineTo(0, wall.h); s.closePath()
  const g = new ExtrudeGeometry(s, { depth: wall.th, bevelEnabled: false, curveSegments: 16 })
  const dir = new Vector3(wall.b[0] - wall.a[0], 0, wall.b[1] - wall.a[1]).normalize()
  const n = new Vector3(wall.inward[0], 0, wall.inward[1])
  g.applyMatrix4(new Matrix4().makeBasis(dir, new Vector3(0, 1, 0), n).setPosition(wall.a[0] - 50, 0, wall.a[1] - 38))
  return g
}

/** an apse room's half-round east end, as a band of wall (model coordinates) */
export function apseBand([x, y, , d]: [number, number, number, number], w: number, th: number, h: number): BufferGeometry {
  const cx = x + w - 50, cy = -(y + d / 2 - 38), R = d / 2
  const s = new Shape()
  s.moveTo(cx, cy + R)
  s.absarc(cx, cy, R, Math.PI / 2, -Math.PI / 2, true)
  s.lineTo(cx, cy - R + th)
  s.absarc(cx, cy, R - th, -Math.PI / 2, Math.PI / 2, false)
  s.closePath()
  const g = new ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 24 })
  g.rotateX(-Math.PI / 2)
  return g
}

/** a rectangular room's (or context wall's) walls with their doorways, as one geometry; null when no route crosses them */
export function archedWalls(rect: [number, number, number, number], th: number, h: number, apse = false): BufferGeometry | null {
  const segs = routeSegments(), walls = rectWalls(rect, th, h, apse)
  const ops = walls.map((w) => openings(w, segs))
  if (!ops.some((o) => o.length)) return null
  const flatten = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g) // some parts come out non-indexed already
  const parts = walls.map((w, i) => flatten(wallGeometry(w, ops[i])))
  if (apse) parts.push(flatten(apseBand(rect, rect[2], th, h)))
  for (const p of parts) p.clearGroups()
  return mergeGeometries(parts)
}
