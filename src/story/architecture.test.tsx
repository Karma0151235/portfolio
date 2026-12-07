import { Group } from 'three'
import { work } from '@/content'
import { BUILDERS } from '@/sketch/builders'
import { rng } from '@/sketch/rng'

describe('product architecture', () => {
  it.each(work.map((s) => [s.slug, s] as const))('%s has a real system drawing', (_slug, s) => {
    const a = s.architecture!
    expect(a, 'architecture').toBeDefined()
    expect(a.nodes.length).toBeGreaterThanOrEqual(3)
    const ids = new Set(a.nodes.map((n) => n.id))
    for (const [x, y] of a.edges) { expect(ids).toContain(x); expect(ids).toContain(y) }
    for (const id of a.path) expect(ids).toContain(id)
    const built = BUILDERS.system(new Group(), a, rng(1))
    for (const id of ids) expect(Object.keys(built.anchors)).toContain(id)
    expect(() => { built.update(0, 0); built.update(1, 4) }).not.toThrow()
  })
})
