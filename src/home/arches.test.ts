import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { FIGURE_H } from './figures'
import { ARCH_W, archHead, openings, rectWalls, routeSegments, wallGeometry } from './arches'
import { ROOMS, CONTEXT_WALLS } from './plan'

const room = (id: string) => ROOMS.find((r) => r.id === id)!
const segs = routeSegments()
/** plan point → model point (as the model lays the plan out) */
const M = (x: number, y: number, h: number) => new Vector3(x - 50, h, y - 38)

describe('arched doorways', () => {
  it('cuts the west door into the Contact porch, on the nave axis', () => {
    const west = rectWalls(room('contact').rect!, 0.7, 6).find((w) => w.a[0] === 0 && w.b[0] === 0)!
    const ops = openings(west, segs)
    expect(ops).toHaveLength(1)
    expect(west.a[1] + (Math.sign(west.b[1] - west.a[1]) * ops[0].at)).toBeCloseTo(38, 5)
  })

  it('opens the nave wherever a route leaves it: west, east, into the north aisle three times and the south once', () => {
    const walls = rectWalls(room('experience').rect!, 0.7, 11)
    const count = (pred: (w: (typeof walls)[number]) => boolean) => walls.filter(pred).reduce((n, w) => n + openings(w, segs).length, 0)
    expect(count((w) => w.a[0] === 7 && w.b[0] === 7)).toBe(1) // west, from the porch
    expect(count((w) => w.a[0] === 50 && w.b[0] === 50)).toBe(1) // east, into the crossing
    expect(count((w) => w.a[1] === 22 && w.b[1] === 22)).toBe(3) // north, to the Tracing Floor and the Song School
    expect(count((w) => w.a[1] === 54 && w.b[1] === 54)).toBe(1) // south, to the Chess Parlour (the Repository stays hidden)
  })

  it('opens both slabs of a shared wall, and the aisle walls the routes pass through', () => {
    const aisle = CONTEXT_WALLS[0]
    const n = rectWalls(aisle.rect, 0.6, aisle.h).reduce((s, w) => s + openings(w, segs).length, 0)
    expect(n).toBe(6) // two routes, each through the aisle's south and north walls
  })

  it('gives low walls a doorway a figure fits through, and tall walls a proportioned one', () => {
    expect(archHead(4)).toBeCloseTo(3.2, 5)
    expect(archHead(11)).toBeGreaterThanOrEqual(FIGURE_H + 0.6) // a visitor walks under it with room to spare
    expect(archHead(7)).toBeGreaterThanOrEqual(FIGURE_H + 0.6)
  })

  it('leaves the doorway open and the rest of the wall solid', () => {
    const west = rectWalls(room('contact').rect!, 0.7, 6).find((w) => w.a[0] === 0 && w.b[0] === 0)!
    const mesh = new Mesh(wallGeometry(west, openings(west, segs)), new MeshBasicMaterial({ side: DoubleSide }))
    const ray = (y: number, h: number) => new Raycaster(M(-3, y, h), new Vector3(1, 0, 0)).intersectObject(mesh).length
    expect(ray(38, 1)).toBe(0) // through the door
    expect(ray(38, archHead(6) - 0.1)).toBe(0) // under the crown
    expect(ray(38, 5.95)).toBeGreaterThan(0) // above it, wall
    expect(ray(38 + ARCH_W / 2 + 0.3, 1)).toBeGreaterThan(0) // beside it, wall
    expect(ray(33, 3)).toBeGreaterThan(0)
  })
})
