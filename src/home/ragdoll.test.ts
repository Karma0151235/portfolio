import { Ragdoll, type Joint } from './ragdoll'
import { FIGURE_H, pose } from './figures'

const H = FIGURE_H
const run = (r: Ragdoll, s: number, each?: () => void) => { for (let t = 0; t < s; t += 1 / 60) { r.step(1 / 60); each?.() } }
const lowest = (r: Ragdoll) => Math.min(...Object.values(r.joints()).map((p) => p[1]))

describe('a figure picked up and dropped', () => {
  it('hangs from where it is held: carried sideways, its feet trail and then hang below', () => {
    const r = Ragdoll.fromPose(pose(0, 'stand'), H)
    const [hx, hy] = r.joints().head
    let k = 0 // carried 3 units across and 2 up over 0.3 s, as a pointer would
    run(r, 0.3, () => { k++; r.pin('head', [hx + Math.min(1, k / 18) * 3, hy + Math.min(1, k / 18) * 2]) })
    expect(r.joints().footL[0]).toBeLessThan(hx + 3 - 0.2) // trailing behind
    run(r, 2.5)
    const j = r.joints()
    expect(Math.abs(j.footL[0] - (hx + 3))).toBeLessThan(0.6)
    expect(j.footL[1]).toBeLessThan(j.head[1] - 2)
  })

  it('falls when let go, never through the floor, and comes to rest', () => {
    const r = Ragdoll.fromPose(pose(0, 'stand'), H)
    r.pin('head', [0, H + 6]); run(r, 1.5)
    r.pin(null)
    let min = Infinity
    run(r, 3, () => { min = Math.min(min, lowest(r)) })
    expect(min).toBeGreaterThanOrEqual(-1e-6)
    expect(r.settled()).toBe(true)
  })

  it('keeps its proportions however it is thrown about', () => {
    const r = Ragdoll.fromPose(pose(0.3, 'walk'), H)
    const before = r.lengths()
    let k = 0
    run(r, 16, () => { k++; r.pin('handL', [(Math.sin(k / 9) * 4 * H) / 3.4, ((3 + Math.cos(k / 7) * 2) * H) / 3.4]) })
    r.lengths().forEach((l, i) => expect(Math.abs(l - before[i]) / before[i]).toBeLessThan(0.05))
  })

  it('falls and swings the same at any size: a figure twice as tall moves like a scaled-up copy', () => {
    const small = Ragdoll.fromPose(pose(0.3, 'walk'), 3), big = Ragdoll.fromPose(pose(0.3, 'walk'), 6)
    let k = 0
    for (let i = 0; i < 40; i++) {
      k++
      small.pin('handL', [Math.sin(k / 9) * 2, 4 + Math.cos(k / 7)]); big.pin('handL', [Math.sin(k / 9) * 4, 8 + Math.cos(k / 7) * 2])
      small.step(1 / 60); big.step(1 / 60)
    }
    const a = small.joints().footR, b = big.joints().footR
    expect(b[0] / 2).toBeCloseTo(a[0], 2); expect(b[1] / 2).toBeCloseTo(a[1], 2)
  })

  it('draws as the same figure: the same lines as a standing one', () => {
    const r = Ragdoll.fromPose(pose(0, 'stand'), H)
    const a = r.toPose(), b = pose(0, 'stand')
    expect(a.head).toHaveLength(b.head.length); expect(a.torso).toHaveLength(b.torso.length)
    expect(a.arms.map((x) => x.length)).toEqual(b.arms.map((x) => x.length))
    expect(a.legs.map((x) => x.length)).toEqual(b.legs.map((x) => x.length))
    // unmoved, it is the standing figure
    expect(a.legs[0][2][0]).toBeCloseTo(b.legs[0][2][0], 0); expect(a.legs[0][2][1]).toBeCloseTo(b.legs[0][2][1], 0)
  })

  it('is picked up by the joint nearest the pointer', () => {
    const r = Ragdoll.fromPose(pose(0, 'stand'), H)
    const j = r.joints()
    const at = (n: Joint) => r.nearest([j[n][0] + 0.05, j[n][1] - 0.05])
    expect(at('head')).toBe('head'); expect(at('footR')).toBe('footR'); expect(at('handL')).toBe('handL')
  })
})
