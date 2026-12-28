import type { LiftKey } from '@/content/lifting'

/**
 * Each lift as a small rig: where the hip, shoulder, feet and hands are at u (0 the top of the rep, 1 the bottom).
 * Knees and elbows are solved from the limbs' lengths, so a limb never stretches.
 */
type Pt = [number, number]
export type Figure = { body: string; ink: string; solid: string; thin: string }

const THIGH = 38, SHIN = 36, TORSO = 44, UPPER = 25, FORE = 24, GROUND = 149
const L = (a: number, b: number, t: number) => a + (b - a) * t
const mix = (p: Pt, q: Pt, t: number): Pt => [L(p[0], q[0], t), L(p[1], q[1], t)]
const r1 = (v: number) => Math.round(v * 10) / 10
const line = (...p: Pt[]) => 'M' + p.map((q) => `${r1(q[0])} ${r1(q[1])}`).join('L')
const box = (x: number, y: number, w: number, h: number) => line([x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y])
const ring = (c: Pt, rx: number, ry = rx, a = 0) => line(...Array.from({ length: 19 }, (_, i): Pt => {
  const t = (i / 18) * Math.PI * 2, x = Math.cos(t) * rx, y = Math.sin(t) * ry
  return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]
}))

/** two limbs of lengths l1 and l2 from a towards b, bending to the side `dir` says */
export function reach(a: Pt, b: Pt, l1: number, l2: number, dir: number): [Pt, Pt, Pt] {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.01
  const m = Math.max(Math.abs(l1 - l2) + 0.1, Math.min(d, l1 + l2 - 0.05)), ux = dx / d, uy = dy / d
  const x = (l1 * l1 - l2 * l2 + m * m) / (2 * m), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)) * dir
  return [a, [a[0] + ux * x - uy * h, a[1] + uy * x + ux * h], [a[0] + ux * m, a[1] + uy * m]]
}
const lean = (hip: Pt, a: number): Pt => [hip[0] + Math.sin(a) * TORSO, hip[1] - Math.cos(a) * TORSO]

/** a body side on; `leg` and `arm` are either where the foot or hand is, or the whole limb */
function side({ hip, sh, leg, arm, look }: { hip: Pt; sh: Pt; leg: Pt | Pt[]; arm: Pt | Pt[]; look?: number }) {
  const a = Math.atan2(sh[0] - hip[0], hip[1] - sh[1]), ha = look ?? a * 0.55, n: Pt = [Math.cos(a), Math.sin(a)]
  const off = (p: Pt, k: number): Pt => [p[0] + n[0] * k, p[1] + n[1] * k], waist = mix(hip, sh, 0.35)
  const whole = (p: Pt | Pt[]): p is Pt[] => Array.isArray(p[0])
  return {
    body: line(off(sh, -7), off(sh, 7), off(waist, 5), off(hip, 6.5), off(hip, -6.5), off(waist, -5), off(sh, -7)) + 'Z' + ring([sh[0] + Math.sin(ha) * 17, sh[1] - Math.cos(ha) * 17], 5.5, 7.5, ha),
    ink: (whole(leg) ? line(...leg) : line(...reach(hip, leg, THIGH, SHIN, -1)) + line(leg, [leg[0] + 9, leg[1] + 1])) + (whole(arm) ? line(...arm) : line(...reach(sh, arm, UPPER, FORE, 1))),
  }
}

const plate = (c: Pt) => ring(c, 18) + ring(c, 8.1) + ring(c, 2)
const floor = 'M16 151L184 151', bench = 'M42 113L124 113M52 113L52 150M114 113L114 150'

function pull(u: number, low: { hip: Pt; lean: number; dx: number }): Figure {
  const hip = mix([100, 75], low.hip, u), sh = lean(hip, L(0.02, low.lean, u)), x = sh[0] + L(1, low.dx, u)
  const hand: Pt = [x, sh[1] + Math.sqrt(49 * 49 - (x - sh[0]) ** 2) - 0.3]
  return { ...side({ hip, sh, leg: [100, GROUND], arm: hand }), solid: plate(hand), thin: floor }
}
function press(u: number, legsOut: boolean): Figure {
  const hip: Pt = [112, 105], hand = mix([72, 56], [80, 93], u)
  return { ...side({ hip, sh: [70, 104], leg: legsOut ? [hip, [148, 103], [184, 102]] : [140, GROUND], arm: hand, look: -1.5 }), solid: plate(hand), thin: bench + floor }
}

export const RIGS: Record<LiftKey, (u: number) => Figure> = {
  squat: (u) => {
    const hip = mix([100, 75], [77, 121], u), sh = lean(hip, L(0.06, 0.62, u)), bar: Pt = [sh[0] - 5, sh[1] + 3]
    return { ...side({ hip, sh, leg: [100, GROUND], arm: [sh, [sh[0] - 6, sh[1] + 22], [bar[0] + 4, bar[1] + 2]] }), solid: plate(bar), thin: floor }
  },
  bench: (u) => press(u, false),
  larsen: (u) => press(u, true),
  // the one lift seen from the front, where the stance is the point
  sumo: (u) => {
    const hip = L(82, 113, u), sh = hip - L(44, 33, u), y = sh + 50, w = L(sh, hip, 0.65)
    return {
      body: line([88, sh], [112, sh], [107, w], [108, hip], [92, hip], [93, w]) + 'Z' + ring([100, sh - 17], 5.5, 7.5),
      ink: [-1, 1].map((s) => line(...reach([100 + s * 5, hip], [100 + s * 34, GROUND], THIGH, SHIN, -s)) + line([100 + s * 34, GROUND], [100 + s * 41, GROUND + 1]) + line(...reach([100 + s * 12, sh + 2], [100 + s * 10, y], UPPER, FORE, -s))).join(''),
      solid: [27, 35, 158, 166].map((x) => box(x, y - 18, 7, 36)).join('') + line([16, y], [184, y]), thin: floor,
    }
  },
  conv: (u) => pull(u, { hip: [71, 103], lean: 1.12, dx: -6 }),
  sldl: (u) => pull(u, { hip: [78, 80], lean: 1.42, dx: -13 }),
  incline: (u) => {
    const hand = mix([66, 38], [80, 84], u)
    return { ...side({ hip: [88, 120], sh: [60, 86], leg: [124, GROUND], arm: hand, look: -0.55 }), solid: box(hand[0] - 9, hand[1] - 6, 18, 12), thin: 'M46 80L82 127L112 127M96 127L96 150M62 101L62 150' + floor }
  },
}

const ease = (t: number) => t * t * (3 - 2 * t)
/** how low the lift is, p of the way through a rep: down under control, a beat, up, a rest at the top */
export const tempo = (p: number) => (p < 0.4 ? ease(p / 0.4) : p < 0.46 ? 1 : p < 0.74 ? 1 - ease((p - 0.46) / 0.28) : 0)
/** where a figure rests, partway down, so each card reads as its lift */
export const REST = 0.213
