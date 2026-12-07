import { BoxGeometry, BufferGeometry, Vector3 } from 'three'
import { rng } from './rng'
import { sketchEdges } from './sketchEdges'
import { computeProgress } from './progress'

const segs = (g: BufferGeometry) => {
  const a = g.getAttribute('position').array, out: [Vector3, Vector3][] = []
  for (let i = 0; i < a.length; i += 6) out.push([new Vector3(a[i], a[i + 1], a[i + 2]), new Vector3(a[i + 3], a[i + 4], a[i + 5])])
  return out
}

describe('rng', () => {
  it('is deterministic for a seed', () => {
    const a = rng(7), b = rng(7)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })
  it('stays in [0,1)', () => {
    const r = rng(3)
    for (let i = 0; i < 200; i++) { const v = r(); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1) }
  })
})

describe('sketchEdges', () => {
  it('overshoots each box edge by at most 36% and keeps a second stroke', () => {
    const [main, second] = sketchEdges(new BoxGeometry(1, 1, 1), 1, rng(1))
    const m = segs(main), s = segs(second)
    expect(m).toHaveLength(12)
    expect(s).toHaveLength(12)
    for (const [p, q] of m) {
      const len = p.distanceTo(q)
      expect(len).toBeGreaterThanOrEqual(1)
      expect(len).toBeLessThanOrEqual(1.36 + 1e-9)
    }
  })
})

describe('computeProgress', () => {
  it('is 0 before the figure enters and 1 once its centre passes mid-screen', () => {
    expect(computeProgress(800, 500, 800)).toBe(0)
    expect(computeProgress(-1000, 500, 800)).toBe(1)
    const mid = computeProgress(400, 500, 800)
    expect(mid).toBeGreaterThan(0)
    expect(mid).toBeLessThan(1)
  })
})
