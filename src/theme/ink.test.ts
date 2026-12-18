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

describe('touches: whether the ink has reached a box yet', () => {
  it('a box by the knob is touched early, one in the far corner only at the end', () => {
    const ink = createInk({ origin: [1200, 30], width: 1280, height: 800, rnd: () => 0.5 })
    ink.frame(0.05, 0)
    expect(ink.touches(1180, 10, 1220, 50)).toBe(true)
    expect(ink.touches(10, 700, 200, 790)).toBe(false)
    ink.frame(1, 1)
    expect(ink.touches(10, 700, 200, 790)).toBe(true)
  })
  it('a box smaller than a grid cell is still found', () => {
    const ink = createInk({ origin: [400, 300], width: 800, height: 600, rnd: () => 0.5 })
    ink.frame(0.02, 0)
    expect(ink.touches(399, 299, 401, 301)).toBe(true)
  })
})

describe('frame with a mask: the lens is kept off the parts that show their own new theme', () => {
  it('a masked point inside the ink is left out of the outline; the field and touches still see the ink there', () => {
    const ink = createInk({ origin: [400, 300], width: 800, height: 600, rnd: () => 0.5, cell: 10 })
    const { cols, rows } = ink.grid
    expect(ink.field.length).toBe(cols * rows)
    const mask = new Uint8Array(cols * rows)
    // a block of points round the origin, deep inside the ink at k = 0.3
    for (let j = 25; j <= 35; j++) for (let i = 35; i <= 45; i++) mask[j * cols + i] = 1
    const plain = ink.frame(0.3, 0), cut = ink.frame(0.3, 0, mask)
    expect(cut.d).not.toBe(plain.d)
    expect(cut.d).not.toMatch(/M3[5-9]0 300H/) // no inked run starts inside the block
    expect(cut.coverage).toBe(plain.coverage)
    expect(ink.field[30 * cols + 40]).toBeGreaterThan(0)
    expect(ink.touches(399, 299, 401, 301)).toBe(true)
  })
  it('a mask over points the ink has not reached changes nothing', () => {
    const ink = createInk({ origin: [400, 300], width: 800, height: 600, rnd: () => 0.5, cell: 10 })
    const { cols, rows } = ink.grid, mask = new Uint8Array(cols * rows)
    mask[2 * cols + 2] = 1
    expect(ink.frame(0.05, 0, mask).d).toBe(ink.frame(0.05, 0).d)
  })
})

describe('frame with a mask asked for once the field is up to date', () => {
  it('the asker sees this frame\'s ink, and what it returns shapes this frame\'s outline', () => {
    const ink = createInk({ origin: [400, 300], width: 800, height: 600, rnd: () => 0.5, cell: 10 })
    const { cols, rows } = ink.grid
    ink.frame(0.02, 0)
    let seen = false
    const all = new Uint8Array(cols * rows).fill(1)
    const f = ink.frame(0.5, 0, () => { seen = ink.touches(10, 10, 60, 60) || ink.touches(390, 290, 410, 310); return all })
    expect(seen).toBe(true)
    expect(f.d).toBe('M0 0Z')
  })
})

describe('within: the last frame\'s ink, only over chosen points (the lens behind a drawing)', () => {
  it('traces the ink where chosen and nothing elsewhere', () => {
    const ink = createInk({ origin: [400, 300], width: 800, height: 600, rnd: () => 0.5, cell: 10 })
    const { cols, rows } = ink.grid
    ink.frame(0.3, 0)
    const keep = new Uint8Array(cols * rows)
    expect(ink.within(keep)).toBe('M0 0Z')
    for (let j = 25; j <= 35; j++) for (let i = 35; i <= 45; i++) keep[j * cols + i] = 1
    const d = ink.within(keep)
    expect(d.length).toBeGreaterThan(20)
    // every corner of the outline lies in the chosen block (points 350..450 × 250..350, give or take a cell)
    const nums = d.replace(/[MLHVZ]/g, ' ').trim().split(/\s+/).map(Number)
    expect(Math.min(...nums)).toBeGreaterThanOrEqual(240)
    expect(Math.max(...nums)).toBeLessThanOrEqual(460)
  })
})

describe('the lens and the lens beneath a drawing meet edge to edge, never overlapping', () => {
  it('both outlines cross halfway between a masked point and its neighbour', () => {
    const ink = createInk({ origin: [400, 300], width: 800, height: 600, rnd: () => 0.5, cell: 10 })
    const { cols, rows } = ink.grid, mask = new Uint8Array(cols * rows)
    for (let j = 0; j < rows; j++) for (let i = 70; i < cols; i++) mask[j * cols + i] = 1 // far from the ink's heart, where it is smooth
    const xs = (d: string) => [...d.matchAll(/[ML](-?[\d.]+) /g)].map((m) => Number(m[1])).concat([...d.matchAll(/H(-?[\d.]+)/g)].map((m) => Number(m[1])))
    const veil = ink.frame(1, 0, mask).d, under = ink.within(mask)
    // exactly halfway, on a whole pixel: two soft edges laid side by side would leave a faint line between them
    expect(Math.max(...xs(veil))).toBe(695)
    expect(Math.min(...xs(under))).toBe(695)
  })
})
