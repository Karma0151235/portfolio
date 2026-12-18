import { createInk } from './ink'

/** a seeded random source, so every run grows the same ink */
const seeded = (s = 7) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
const desk = (rnd = seeded()) => createInk({ origin: [1395, 28], width: 1440, height: 900, rnd })

describe('the ink', () => {
  it('starts as a small blob at the knob', () => {
    const f = desk().frame(0, 0)
    expect(f.coverage).toBeLessThan(0.01)
    expect(f.full).toBe(false)
  })
  it('is never an empty outline, which a browser would read as no clip at all (the whole new page at once)', () => {
    const ink = createInk({ origin: [-500, -500], width: 400, height: 300, rnd: seeded() }) // the knob off screen
    expect(ink.frame(0, 0).d.length).toBeGreaterThan(0)
    expect(ink.frame(0, 0).d).toMatch(/^M/)
  })
  it('starts slow, then floods', () => {
    expect(desk().frame(0.4, 0.68).coverage).toBeLessThan(0.12)
    expect(desk().frame(0.8, 1.36).coverage).toBeGreaterThan(0.5)
  })
  it('covers the whole page by the end, at any size and shape', () => {
    for (const [w, h, o] of [[1440, 900, [1395, 28]], [375, 812, [340, 24]], [812, 375, [780, 20]], [1920, 1080, [60, 1040]]] as const) {
      expect(createInk({ origin: [o[0], o[1]], width: w, height: h, rnd: seeded() }).frame(1, 1.7).full, `${w}x${h}`).toBe(true)
    }
  })
  it('never writes NaN into the outline', () => {
    const ink = desk(seeded(3)), r = seeded(11)
    for (let n = 0; n < 50; n++) { const k = r(); expect(ink.frame(k, k * 1.7).d).not.toMatch(/NaN|Infinity/) }
  })
  it('only ever grows', () => {
    const ink = desk()
    let last = 0
    for (let k = 0; k <= 1.0001; k += 0.05) { const c = ink.frame(k, k * 1.7).coverage; expect(c).toBeGreaterThanOrEqual(last - 0.003); last = c }
  })
  it('draws lumps and droplets, not a plain circle: its outline is longer than a circle of the same area', () => {
    const ink = desk(), f = ink.frame(0.55, 0.9)
    const area = f.coverage * 1440 * 900, circle = 2 * Math.PI * Math.sqrt(area / Math.PI)
    expect(f.edge).toBeGreaterThan(circle * 0.75) // a quarter-ish disc in the corner has less edge than a full circle; lumps add it back
  })
})
