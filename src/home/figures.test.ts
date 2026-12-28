import { FIGURE_H, Walker, formatVisit, pose, routeLine } from './figures'
import { NODES, ROOM_NODE, route } from './walk'

/** a repeatable random stream */
const seeded = (s = 7) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
const near = (p: [number, number], q: readonly number[], r = 1.2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r

describe('scale figures', () => {
  it('are large: well over the height of a low aisle wall', () => {
    expect(FIGURE_H).toBeGreaterThanOrEqual(4.5)
  })
})

describe('a scale figure', () => {
  it('strides when walking and stands square when still', () => {
    const w = pose(0.25, 'walk'), s = pose(0, 'stand')
    expect(Math.abs(w.legs[0][2][0] - w.legs[1][2][0])).toBeGreaterThan(10)
    expect(s.legs[0][2][0] + s.legs[1][2][0]).toBeCloseTo(64, 5) // feet mirror each other about the centre line
  })

  it('has its feet on the ground and its head near the top of its box', () => {
    const p = pose(0, 'stand')
    expect(Math.max(...p.legs.map((l) => l[2][1]))).toBeCloseTo(150, 0)
    expect(Math.min(...p.head.map((h) => h[1]))).toBeLessThan(15)
  })
})

describe('a visitor walking their route', () => {
  it('goes in, pauses in each room they opened, in order, and leaves, again and again', () => {
    const visit = { t: 0, rooms: ['experience', 'treasury'] as const }
    const w = new Walker({ t: 0, rooms: [...visit.rooms] }, seeded(), { startOutside: true })
    const stopsSeen: string[] = [], pauses: number[] = []
    let paused = 0
    for (let s = 0; s < 600; s += 0.05) {
      w.update(0.05)
      if (w.state === 'paused') paused += 0.05
      else if (paused) {
        pauses.push(paused); paused = 0
        const at = Object.entries(NODES).find(([, q]) => near(w.position, q, 2))
        if (at) stopsSeen.push(at[0])
      }
      if (w.state === 'outside') expect(w.alpha).toBe(0)
      for (const r of ['repository']) expect(ROOM_NODE[r as 'repository']).toBeNull()
    }
    expect(stopsSeen.slice(0, 2)).toEqual([ROOM_NODE.experience, ROOM_NODE.treasury])
    expect(stopsSeen.slice(2, 4)).toEqual([ROOM_NODE.experience, ROOM_NODE.treasury]) // round again
    for (const p of pauses) { expect(p).toBeGreaterThanOrEqual(1.95); expect(p).toBeLessThanOrEqual(5.05) }
  })

  it('starts somewhere along its walk, so the building is not empty on arrival', () => {
    const w = new Walker({ t: 0, rooms: ['projects'] }, seeded(3))
    expect(w.state).toBe('walking')
    expect(w.alpha).toBeGreaterThan(0)
  })

  it('walks at about a museum pace, and its legs keep time with the ground it covers', () => {
    const w = new Walker({ t: 0, rooms: [] }, seeded(5), { startOutside: true })
    while (w.state === 'outside') w.update(0.05)
    const p0 = [...w.position], ph0 = w.phase
    w.update(0.5)
    // 1.2 units a second for a 3.4-unit figure; a taller one walks faster as the square root of its height, as people do
    expect(Math.hypot(w.position[0] - p0[0], w.position[1] - p0[1])).toBeCloseTo(0.5 * 1.2 * Math.sqrt(FIGURE_H / 3.4), 1)
    expect(w.phase).not.toBe(ph0)
  })

  it('stands still in its first room when motion is reduced', () => {
    const w = new Walker({ t: 0, rooms: ['education'] }, seeded(), { still: true })
    const p = [...w.position]
    for (let i = 0; i < 100; i++) w.update(0.1)
    expect(w.position).toEqual(p)
    expect(near(w.position, NODES[ROOM_NODE.education!], 1.5)).toBe(true)
    expect(w.state).toBe('paused')
  })

  it('never walks a path through the hidden room', () => {
    for (const n of route(['repository', 'contact']).path) expect(n).not.toBe('rep')
  })
})

describe('the visitor label', () => {
  const KL = 'Asia/Kuala_Lumpur'
  const now = Date.parse('2026-12-09T06:00:00Z') // 2 pm in KL, Wed 9 Dec
  it('says today, yesterday, or the date, with the time, in the viewer\'s zone', () => {
    expect(formatVisit(Date.parse('2026-12-09T01:30:00Z'), now, KL)).toBe('today · 9:30 am')
    expect(formatVisit(Date.parse('2026-12-08T06:14:00Z'), now, KL)).toBe('yesterday · 2:14 pm')
    expect(formatVisit(Date.parse('2026-12-01T12:05:00Z'), now, KL)).toBe('Tue 1 Dec · 8:05 pm')
  })
  it('names the rooms walked, keeping the hidden one hidden', () => {
    expect(routeLine(['experience', 'repository', 'contact'])).toBe('Experience → Contact')
    expect(routeLine([])).toBe('Looked at the plan')
  })
})

describe('a visitor picked up and put down', () => {
  const onRoute = (w: Walker) => {
    const p = w.position
    let d = Infinity
    for (let i = 0; i < w.path.length - 1; i++) {
      const [x1, y1] = NODES[w.path[i]], [x2, y2] = NODES[w.path[i + 1]], dx = x2 - x1, dy = y2 - y1
      const t = Math.max(0, Math.min(1, ((p[0] - x1) * dx + (p[1] - y1) * dy) / (dx * dx + dy * dy || 1)))
      d = Math.min(d, Math.hypot(x1 + t * dx - p[0], y1 + t * dy - p[1]))
    }
    return d
  }

  it('hangs while held, and stays where it was picked up', () => {
    const w = new Walker({ t: 0, rooms: ['projects'] }, seeded(11))
    const at = [...w.position]
    w.grab()
    expect(w.state).toBe('held')
    for (let i = 0; i < 60; i++) w.update(1 / 60)
    expect(w.position).toEqual(at)
    expect(w.figurePose().legs).toHaveLength(2)
  })

  it('let go, it falls, gets up, walks back to its route and carries on', () => {
    const w = new Walker({ t: 0, rooms: ['projects', 'education'] }, seeded(4))
    const rag = w.grab()
    const j = rag.joints()
    for (let i = 0; i < 40; i++) { rag.pin('head', [j.head[0] + 4 * Math.min(1, i / 20), j.head[1] + 3]); w.update(1 / 60, [0, 1]) } // carried 4 units along plan +y
    w.release()
    const seen = new Set<string>()
    for (let s = 0; s < 30 && !(seen.has('returning') && w.state === 'walking'); s += 1 / 60) { w.update(1 / 60, [0, 1]); seen.add(w.state) }
    expect([...seen]).toEqual(expect.arrayContaining(['falling', 'rising', 'returning']))
    expect(w.state).toMatch(/walking|paused/)
    expect(onRoute(w)).toBeLessThan(1.2)
  })

  it('puts down where it was dropped: carried sideways, it gets up there, not back where it was lifted', () => {
    const w = new Walker({ t: 0, rooms: [] }, seeded(9), { startOutside: true })
    while (w.state !== 'paused') w.update(0.05) // standing in the nave
    const at = [...w.position]
    const rag = w.grab()
    const j = rag.joints()
    const s = FIGURE_H / 3.4 // carried about a body's width, whatever the figures' size
    for (let i = 0; i < 40; i++) { rag.pin('head', [j.head[0] + 3 * s * Math.min(1, i / 20), j.head[1] + s]); w.update(1 / 60, [0, 1]) }
    w.release()
    while ((w.state as string) !== 'returning') w.update(1 / 60, [0, 1])
    expect(w.position[1] - at[1]).toBeGreaterThan(2 * s) // moved along +y, the figure's "right" in the plan
  })

  it('dropped outside the building, leaves, and comes back in through the west door', () => {
    const w = new Walker({ t: 0, rooms: ['treasury'] }, seeded(2), { startOutside: true })
    while (w.state !== 'paused') w.update(0.05) // in the Treasury
    const rag = w.grab()
    const j = rag.joints()
    for (let i = 0; i < 60; i++) { rag.pin('head', [j.head[0] + 9 * Math.min(1, i / 40), j.head[1] + 1]); w.update(1 / 60, [0, 1]) } // carried south, onto the open ground short of the Lifting Yard
    w.release()
    const seen: string[] = []
    for (let s = 0; s < 40; s += 1 / 30) { w.update(1 / 30, [0, 1]); if (seen[seen.length - 1] !== w.state) seen.push(w.state); if (seen.includes('outside') && (w.state as string) === 'walking') break }
    expect(seen).toContain('outside')
    expect(w.state).toBe('walking')
    expect(w.position[0]).toBeLessThan(4) // coming in at the west door
  })
})
