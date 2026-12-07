import { Group, Mesh, Object3D } from 'three'
import { BUILDER_NAMES } from '@/content/types'
import { allStories } from '@/content'
import { BUILDERS } from '.'
import { rng } from '../rng'

const DEFAULTS: Record<string, unknown> = {
  city: { count: 20, flagships: 4 }, stack: { sheets: 30, ring: 10 }, spineGate: { keep: 20, drop: 10 },
  towers: { count: 6, siloed: true }, pipeline: { stations: ['A', 'B', 'C'] }, crowd: { count: 12, grouped: true },
  scatter: { count: 12, ordered: true }, platform: { tiers: 3 }, bridge: { towers: 6, spans: 5 },
  gap: { from: 'A', to: 'B', closed: true }, desks: {}, sprints: {}, boardroom: {}, sources: {}, agents: {}, audience: {}, route: {}, tether: {}, compare: {}, signoff: {}, upgrade: {}, wayfind: {}, system: { nodes: [{ id: 'a', label: 'A', tech: 't', kind: 'ui', col: 0 }, { id: 'b', label: 'B', tech: 't', kind: 'store', col: 1 }], edges: [['a', 'b']], path: ['a', 'b'], caption: '' }, strata: { layers: [{ label: 'a', thickness: 1 }, { label: 'b', thickness: 0.5 }] },
}

const visibleBoxes = (root: Object3D) => {
  const out: Object3D[] = []
  root.traverse((o) => { if ((o as Mesh).isMesh && o.parent?.visible !== false && o.visible) out.push(o.parent!) })
  return out
}

describe.each(BUILDER_NAMES)('builder %s', (name) => {
  it('builds, updates and ends fully built', () => {
    const b = BUILDERS[name]
    expect(b).toBeDefined()
    const root = new Group()
    const built = b!(root, DEFAULTS[name], rng(1))
    expect(root.children.length).toBeGreaterThan(0)
    expect(() => { built.update(0, 0); built.update(0.5, 2); built.update(1, 5) }).not.toThrow()
    const boxes = visibleBoxes(root)
    expect(boxes.length).toBeGreaterThan(0)
    for (const g of boxes) {
      let s = 1, o: Object3D | null = g
      while (o && o !== root) { s *= o.scale.y; o = o.parent }
      expect(s).toBeGreaterThan(0.5)
    }
  })
})

describe('figures', () => {
  it('never reuse a builder within one story, and each has a brief', () => {
    for (const story of allStories) {
      const used = story.steps.map((s) => s.figure.builder)
      expect(new Set(used).size, `${story.slug}: ${used.join(', ')}`).toBe(used.length)
      for (const s of story.steps) expect(s.figure.brief?.length ?? 0, `${story.slug}: ${s.heading}`).toBeGreaterThan(30)
    }
  })
})

describe('content labels', () => {
  it('only point at anchors their builder provides', () => {
    for (const story of allStories) for (const step of story.steps) {
      const built = BUILDERS[step.figure.builder]!(new Group(), step.figure.params, rng(1))
      for (const l of step.figure.labels) if (typeof l.anchor === 'string') expect(Object.keys(built.anchors), `${story.slug}: ${l.anchor}`).toContain(l.anchor)
    }
  })
})
