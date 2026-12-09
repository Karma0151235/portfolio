import type { Pose } from './figures'

/**
 * A scale figure as a ragdoll: eleven joints joined by sticks, in the figure's own upright plane (x across,
 * y up, model units, the ground at y = 0). Verlet integration with stick constraints: pin a joint to the pointer
 * and the rest hangs from it and swings; let go and it falls, lands and lies still.
 */
export type Joint = 'head' | 'neck' | 'hip' | 'elbowL' | 'elbowR' | 'handL' | 'handR' | 'kneeL' | 'kneeR' | 'footL' | 'footR'
type V = [number, number]
const JOINTS: Joint[] = ['head', 'neck', 'hip', 'elbowL', 'elbowR', 'handL', 'handR', 'kneeL', 'kneeR', 'footL', 'footR']
const STICKS: [Joint, Joint][] = [
  ['head', 'neck'], ['neck', 'hip'], ['head', 'hip'],
  ['neck', 'elbowL'], ['elbowL', 'handL'], ['neck', 'elbowR'], ['elbowR', 'handR'],
  ['hip', 'kneeL'], ['kneeL', 'footL'], ['hip', 'kneeR'], ['kneeR', 'footR'],
]
/** gravity in figure-heights a second², so a figure of any size falls and swings the same way */
const GRAVITY = 30 / 3.4, DAMPING = 0.98, ITERATIONS = 8, SUBSTEPS = 2

const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const avg = (ps: V[]): V => ps.reduce<V>((s, p) => [s[0] + p[0] / ps.length, s[1] + p[1] / ps.length], [0, 0])

/** a frame from `o` towards `to`: express points in it, and place them in another such frame */
const frame = (o: V, to: V) => { const dx = to[0] - o[0], dy = to[1] - o[1], l = Math.hypot(dx, dy) || 1; return { o, u: [dx / l, dy / l] as V, v: [-dy / l, dx / l] as V } }
type F = ReturnType<typeof frame>
const into = (f: F, p: V): V => [(p[0] - f.o[0]) * f.u[0] + (p[1] - f.o[1]) * f.u[1], (p[0] - f.o[0]) * f.v[0] + (p[1] - f.o[1]) * f.v[1]]
const outOf = (f: F, [s, t]: V): V => [f.o[0] + s * f.u[0] + t * f.v[0], f.o[1] + s * f.u[1] + t * f.v[1]]

export class Ragdoll {
  private pos = new Map<Joint, V>()
  private prev = new Map<Joint, V>()
  private rest: number[]
  private pinned: { j: Joint; at: V } | null = null
  /** the pose it was made from, in local units, to draw the body's outline around the joints */
  private tpl: { head: V[]; torso: V[]; shoulders: V[]; hips: V[]; neck: V; hip: V; headC: V }

  private constructor(private k: number, joints: Record<Joint, V>, tpl: Ragdoll['tpl']) {
    for (const j of JOINTS) { this.pos.set(j, [...joints[j]]); this.prev.set(j, [...joints[j]]) }
    this.rest = STICKS.map(([a, b]) => Math.hypot(joints[a][0] - joints[b][0], joints[a][1] - joints[b][1]))
    this.tpl = tpl
  }

  /** from a drawn pose (64 × 160 box, feet at y = 150) of a figure `H` units tall */
  static fromPose(p: Pose, H: number): Ragdoll {
    const k = H / 140, L = ([x, y]: V): V => [(x - 32) * k, (150 - y) * k]
    const torso = p.torso.map(L), head = p.head.map(L)
    const neck = mid(torso[0], torso[4]), hip = mid(torso[8], torso[9]), headC = avg(head.slice(0, -1))
    const joints: Record<Joint, V> = {
      head: headC, neck, hip,
      elbowL: L(p.arms[0][1]), handL: L(p.arms[0][2]), elbowR: L(p.arms[1][1]), handR: L(p.arms[1][2]),
      kneeL: L(p.legs[0][1]), footL: L(p.legs[0][2]), kneeR: L(p.legs[1][1]), footR: L(p.legs[1][2]),
    }
    return new Ragdoll(k, joints, { head, torso, shoulders: p.arms.map((a) => L(a[0])), hips: p.legs.map((l) => L(l[0])), neck, hip, headC })
  }

  joints(): Record<Joint, V> { return Object.fromEntries(JOINTS.map((j) => [j, [...this.pos.get(j)!]])) as Record<Joint, V> }
  lengths(): number[] { return STICKS.map(([a, b]) => { const p = this.pos.get(a)!, q = this.pos.get(b)!; return Math.hypot(p[0] - q[0], p[1] - q[1]) }) }

  /** hold joint `j` at `at`; null lets go (it keeps the speed it was moving at) */
  pin(j: Joint | null, at?: V) { this.pinned = j && at ? { j, at } : null }

  nearest(p: V): Joint {
    let best: Joint = 'hip', d = Infinity
    for (const j of JOINTS) { const q = this.pos.get(j)!, e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; best = j } }
    return best
  }

  step(dt: number) {
    const h = dt / SUBSTEPS
    for (let s = 0; s < SUBSTEPS; s++) {
      for (const j of JOINTS) {
        const p = this.pos.get(j)!, q = this.prev.get(j)!
        if (this.pinned?.j === j) { q[0] = p[0]; q[1] = p[1]; p[0] = this.pinned.at[0]; p[1] = this.pinned.at[1]; continue }
        const vx = (p[0] - q[0]) * DAMPING, vy = (p[1] - q[1]) * DAMPING
        q[0] = p[0]; q[1] = p[1]
        p[0] += vx; p[1] += vy - GRAVITY * this.k * 140 * h * h
      }
      for (let it = 0; it < ITERATIONS; it++) {
        STICKS.forEach(([a, b], i) => {
          const p = this.pos.get(a)!, q = this.pos.get(b)!
          const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1e-6, diff = (l - this.rest[i]) / l
          const pa = this.pinned?.j === a, pb = this.pinned?.j === b
          const wa = pa ? 0 : pb ? 1 : 0.5, wb = pb ? 0 : pa ? 1 : 0.5
          p[0] += dx * diff * wa; p[1] += dy * diff * wa
          q[0] -= dx * diff * wb; q[1] -= dy * diff * wb
        })
        for (const j of JOINTS) {
          const p = this.pos.get(j)!, q = this.prev.get(j)!
          if (p[1] < 0) { p[1] = 0; q[1] = 0; q[0] = p[0] - (p[0] - q[0]) * 0.5 } // the floor, with a little friction
        }
      }
    }
  }

  /** still, and lying on the ground */
  settled(): boolean {
    if (this.pinned) return false
    let moving = 0, low = Infinity
    for (const j of JOINTS) { const p = this.pos.get(j)!, q = this.prev.get(j)!; moving = Math.max(moving, Math.hypot(p[0] - q[0], p[1] - q[1])); low = Math.min(low, p[1]) }
    return moving < 0.002 && low < 0.05
  }

  /** the figure drawn around its joints, in the pose box: the same lines as the pose it was made from */
  toPose(): Pose {
    const J = this.joints(), t = this.tpl, k = this.k
    const B = ([x, y]: V): [number, number] => [x / k + 32, 150 - y / k]
    const body0 = frame(t.neck, t.hip), body = frame(J.neck, J.hip)
    const head0 = frame(t.neck, t.headC), head = frame(J.neck, J.head)
    const onBody = (p: V) => B(outOf(body, into(body0, p)))
    return {
      head: t.head.map((p) => B(outOf(head, into(head0, p)))),
      torso: t.torso.map(onBody),
      arms: [[onBody(t.shoulders[0]), B(J.elbowL), B(J.handL)], [onBody(t.shoulders[1]), B(J.elbowR), B(J.handR)]],
      legs: [[onBody(t.hips[0]), B(J.kneeL), B(J.footL)], [onBody(t.hips[1]), B(J.kneeR), B(J.footR)]],
    }
  }
}
