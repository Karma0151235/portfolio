import { EDGES, NODES, ROOM_NODE, nearestOnRoute, route } from './walk'
import { ROOMS, columns } from './plan'

describe('the walking graph', () => {
  it('goes in at the west door, visits the rooms in the order they were opened, and comes back out', () => {
    const { path, stops } = route(['experience', 'contact'])
    expect(path.slice(0, 2)).toEqual(['out', 'contact'])
    expect(path.slice(-2)).toEqual(['contact', 'out'])
    const exp = path.indexOf(ROOM_NODE.experience!), back = path.lastIndexOf(ROOM_NODE.contact!)
    expect(stops.map((i) => path[i])).toEqual([ROOM_NODE.experience, ROOM_NODE.contact])
    expect(exp).toBeLessThan(stops[1])
    expect(back).toBeGreaterThan(exp)
  })

  it('never walks into the Repository: a visit there is a visit to nowhere', () => {
    expect(route(['repository'])).toEqual(route([]))
    for (const n of route(['repository', 'projects']).path) expect(n).not.toMatch(/rep/)
  })

  it('with no rooms, walks in to the nave, pauses, and leaves', () => {
    const { path, stops } = route([])
    expect(stops.map((i) => path[i])).toEqual(['exp'])
    expect(path[0]).toBe('out'); expect(path[path.length - 1]).toBe('out')
  })

  it('collapses repeats and ignores rooms it does not know', () => {
    expect(route(['projects', 'projects', 'nowhere' as never]).stops).toHaveLength(1)
  })

  it('takes the shortest way between rooms, along edges only', () => {
    const { path } = route(['songschool', 'treasury'])
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i]
      expect(EDGES.some(([x, y]) => (x === a && y === b) || (x === b && y === a))).toBe(true)
    }
  })

  it('has a node for every room but the Repository, inside that room', () => {
    for (const r of ROOMS) {
      const n = ROOM_NODE[r.id]
      if (r.id === 'repository') { expect(n).toBeNull(); continue }
      const [x, y] = NODES[n!], [a, b, w, h] = r.rect!
      expect(x).toBeGreaterThan(a); expect(x).toBeLessThan(a + w + (r.apse ? h / 2 : 0))
      expect(y).toBeGreaterThan(b); expect(y).toBeLessThan(b + h)
    }
  })

  it('keeps every route at least a shoulder away from every column', () => {
    for (const [a, b] of EDGES) {
      const [x1, y1] = NODES[a], [x2, y2] = NODES[b]
      for (const [cx, cy] of columns()) {
        const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / (dx * dx + dy * dy)))
        expect(Math.hypot(x1 + t * dx - cx, y1 + t * dy - cy)).toBeGreaterThan(1.8)
      }
    }
  })

  it('finds the nearest point on a route, to walk back to after being dropped', () => {
    const { path } = route(['projects'])
    const i = path.indexOf('n3')
    const near = nearestOnRoute(path, [NODES.n3[0] + 3, NODES.n3[1] + 1.5])
    expect(near.seg).toBe(i)
    expect(near.t).toBeGreaterThan(0); expect(near.t).toBeLessThan(1)
  })
})
