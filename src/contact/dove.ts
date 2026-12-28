/**
 * The paper dove: a folded bird in the site's card and ink. Its corners are points in space, turned and flattened here,
 * so the wings really fold and each face takes its own shade. `facets` gives the faces back to front, ready to draw.
 */
type V = [number, number, number]
export type Facet = { d: string; shade: number }

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const LIGHT: V = [0.3, 0.86, 0.42]

const mix = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

/**
 * Seven faces: head, breast, tail, and two to each wing. x forward, y up, z to the bird's right. `flap` and `tip` are
 * the wing's angles at the shoulder and the crease; `fold` runs from 0, a flat square sheet with one crease down its
 * diagonal, to 1, the bird. Flat, each outer wing is half the sheet and every other face lies closed in the crease.
 */
function faces(flap: number, tip: number, fold: number): V[][] {
  // the breast and tail rise first, then the wings come up
  const body = Math.min(1, fold / 0.6), wing = Math.max(0, Math.min(1, (fold - 0.25) / 0.75)), low = -1.1
  const on = (x: number, z = 0): V => [x, low, z], p = (flat: V, bird: V, k = body) => mix(flat, bird, k * k * (3 - 2 * k))
  const B = p(on(4.2), [4.7, 1.2, 0]), N = p(on(1.8), [2.4, 1.5, 0]), C = p(on(1.4), [1.7, -1.1, 0]), R = p(on(-2), [-2.3, 0.3, 0])
  const out: V[][] = [[B, N, C], [N, C, R], [R, p(on(-4.2), [-5.4, 1.1, 1.1]), p(on(-4.2), [-5.4, 1.1, -1.1])]]
  for (const s of [1, -1]) {
    const at = (x: number, span: number, beyond = 0): V => [x, 0.6 + Math.sin(flap) * span + Math.sin(tip) * beyond, s * (Math.cos(flap) * span + Math.cos(tip) * beyond)]
    const a = p(on(1.8), at(2.2, 0)), b = p(on(-4.2), at(-1.9, 0), wing), c = p(on(4.2), at(1.7, 2.8), wing), e = p(on(0, 4.2 * s), at(-1.7, 2.8, 3.8), wing)
    out.push([a, c, b], [c, e, b])
  }
  return out
}

const f1 = (n: number) => n.toFixed(1)
/** `turn`: which way it faces on the ground, `roll`: its climb on the screen, `size`: px per unit */
export function facets(x: number, y: number, size: number, flap: number, tip: number, turn: number, roll: number, fold = 1): Facet[] {
  const ct = Math.cos(turn), st = Math.sin(turn), P = 0.5, cp = Math.cos(P), sp = Math.sin(P), cr = Math.cos(roll), sr = Math.sin(roll)
  const view = ([a, b, c]: V): V => {
    const X = a * ct + c * st, Z = -a * st + c * ct // turned
    const Y = b * cp - Z * sp, D = b * sp + Z * cp // seen from a little above
    return [X * cr - Y * sr, X * sr + Y * cr, D]
  }
  return faces(flap, tip, fold).map((f) => {
    const n = cross(sub(f[1], f[0]), sub(f[2], f[0])), l = Math.hypot(...n) || 1
    const lit = Math.abs((n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / l) // paper: both sides take the light
    const v = f.map(view)
    return { d: 'M' + v.map((p) => `${f1(x + p[0] * size)} ${f1(y - p[1] * size)}`).join('L') + 'Z', shade: 1 - lit, z: v.reduce((s, p) => s + p[2], 0) / 3 }
  }).sort((a, b) => a.z - b.z).map(({ d, shade }) => ({ d, shade }))
}
export const FACETS = faces(0, 0, 1).length

/** the pickup, as a share of the whole flight */
export const PICKUP = 0.42
type P2 = [number, number]
const bez = (a: P2, b: P2, c: P2, d: P2, t: number): P2 => [0, 1].map((i) => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t * t * c[i] + t ** 3 * d[i]) as P2

/** where the dove is at `t` (0..1): up from its perch at `from`, down to the letter at `at`, and away over the top right corner */
export function flight(t: number, from: P2, at: P2, w: number, h: number): P2 {
  const reach = Math.min(260, w * 0.3)
  if (t < PICKUP) {
    const k = t / PICKUP, e = k * k * (3 - 2 * k)
    return bez(from, [from[0] - 20, from[1] - 130], [at[0] - Math.min(150, reach), at[1] + 10], at, e)
  }
  const k = (t - PICKUP) / (1 - PICKUP), e = k ** 1.45
  return bez(at, [at[0] + reach, at[1] - 26], [w * 0.8, at[1] - h * 0.3], [w + 110, Math.min(-110, at[1] - h * 0.8)], e)
}
