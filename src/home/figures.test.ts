import { Walker, formatVisit, pose, routeLine } from './figures'
import { NODES, ROOM_NODE, route } from './walk'

/** a repeatable random stream */
const seeded = (s = 7) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
const near = (p: [number, number], q: readonly number[], r = 1.2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r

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
    expect(Math.hypot(w.position[0] - p0[0], w.position[1] - p0[1])).toBeCloseTo(0.6, 1)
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
