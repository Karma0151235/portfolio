import { BufferGeometry, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group, LineSegments, Vector3 } from 'three'
import { sketchBox, sketchMesh } from '../sketchBox'
import { lineMats } from '../materials'
import { clamp, easeOut } from '../progress'

type R = () => number

/** A standing figure: body and head blocks. */
export function person(rand: R, red = false, s = 1) {
  const g = new Group()
  g.add(sketchBox(0.34 * s, 0.75 * s, 0.26 * s, { rand, red }))
  const head = sketchBox(0.24 * s, 0.24 * s, 0.24 * s, { rand, red }); head.position.y = 0.82 * s; g.add(head)
  return g
}

/** A cylinder standing on its base. */
export function cyl(r: number, h: number, rand: R, red = false, seg = 10) {
  const geo = new CylinderGeometry(r, r, h, seg); geo.translate(0, h / 2, 0)
  return sketchMesh(geo, Math.max(r * 2, h), false, { rand, red })
}

/** A cone standing on its base. */
export function cone(r: number, h: number, rand: R, red = false, seg = 10) {
  const geo = new ConeGeometry(r, h, seg); geo.translate(0, h / 2, 0)
  return sketchMesh(geo, Math.max(r * 2, h), false, { rand, red })
}

/** A slab running from a to b (ground plane), `w` wide and `h` thick, lifted to `y`. */
export function beam(a: [number, number], b: [number, number], rand: R, { w = 0.3, h = 0.12, y = 0, red = false } = {}) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const g = new Group(); g.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2); g.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0])
  g.add(sketchBox(len, h, w, { rand, red })); return g
}

/** Plain line segments (tethers, leaders): pairs of points. Draw-on by setting drawRange. */
export function lines(pairs: [Vector3, Vector3][], red = false) {
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pairs.flatMap(([a, b]) => [a.x, a.y, a.z, b.x, b.y, b.z]), 3))
  return new LineSegments(geo, red ? lineMats.red : lineMats.inkThin)
}

/** Grow a set of groups upward in sequence over [from, from+span] of progress. */
export function riser(parts: Group[], from = 0, span = 0.6) {
  parts.forEach((g) => { g.scale.y = 0.001 })
  return (p: number) => parts.forEach((g, i) => {
    const k = from + (parts.length > 1 ? (i / (parts.length - 1)) * span * 0.6 : 0)
    g.scale.y = Math.max(0.001, easeOut(clamp((p - k) / (span * 0.4 + 0.001))))
  })
}

export const sway = (root: Group, base: number, t: number, amp = 0.08) => { root.rotation.y = base + Math.sin(t * 0.16) * amp }
