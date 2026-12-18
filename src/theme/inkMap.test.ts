import { describe, it, expect, afterEach } from 'vitest'
import { paintMasks, seeThrough } from './inkMap'

const box = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom })

describe('paintMasks: where the lens goes, and where the drawings show their new theme', () => {
  // a 11 × 11 grid of points, 10 px apart: all inked on the left half (x ≤ 50), none on the right
  const grid = { C: 10, cols: 11, rows: 11 }
  const field = new Float32Array(121).map((_, p) => ((p % 11) * 10 <= 50 ? 1 : -1))
  const at = (x: number, y: number) => (y / 10) * 11 + x / 10

  it('over a drawing, the lens stays off and the drawing takes the new theme where the ink is', () => {
    const { veil, scene, under } = paintMasks(grid, field, [box(0, 0, 100, 100)], [], [])
    expect(under[at(20, 20)]).toBe(1) // the page behind the drawing takes the lens there, from beneath the drawing
    expect(veil[at(20, 20)]).toBe(1)
    expect(veil[at(80, 20)]).toBe(1)
    expect(scene[at(20, 20)]).toBeGreaterThanOrEqual(128)
    expect(scene[at(80, 20)]).toBeLessThan(128)
  })
  it('under the page\'s own text over a drawing, the lens does the work and the drawing keeps the old theme', () => {
    const { veil, scene, under } = paintMasks(grid, field, [box(0, 0, 100, 100)], [box(10, 10, 30, 30)], [])
    expect(veil[at(20, 20)]).toBe(0)
    expect(under[at(20, 20)]).toBe(0)
    expect(veil[at(60, 60)]).toBe(1)
    expect(scene[at(20, 20)]).toBeLessThan(128)
  })
  it('text over a drawing gets the lens right to its edges: the points round it are counted in', () => {
    const { veil } = paintMasks(grid, field, [box(0, 0, 100, 100)], [box(12, 12, 28, 28)], [])
    expect(veil[at(10, 10)]).toBe(0)
    expect(veil[at(30, 30)]).toBe(0)
    // and one step beyond, for what an element paints past its box: a halo, corner ticks
    expect(veil[at(0, 0)]).toBe(0)
    expect(veil[at(40, 40)]).toBe(0)
    expect(veil[at(50, 50)]).toBe(1)
  })
  it('next to text over a drawing, an inked point shows the new theme outright, so the drawing switches exactly where the lens stops', () => {
    const faint = new Float32Array(121).fill(0.2) // inked, but only just: its own value would cross late
    const { scene } = paintMasks(grid, faint, [box(0, 0, 100, 100)], [box(32, 32, 48, 48)], [])
    expect(scene[at(70, 50)]).toBe(255) // beside the text's lensed area (its box, a step round it, out to the points 20..60)
    expect(scene[at(0, 50)]).toBe(255) // at the drawing's own edge
    expect(scene[at(80, 80)]).toBeLessThan(255) // further in, the ink's own soft value
  })
  it('a switched piece keeps the lens off, wherever it is', () => {
    const { veil, under } = paintMasks(grid, field, [], [], [box(60, 60, 90, 90)])
    expect(veil[at(70, 70)]).toBe(1)
    expect(under[at(70, 70)]).toBe(0)
    expect(veil[at(20, 20)]).toBe(0)
  })
  it('away from drawings and pieces, nothing is masked', () => {
    const { veil, scene } = paintMasks(grid, field, [], [], [])
    expect(veil.every((b) => b === 0)).toBe(true)
    expect(scene.every((b) => b < 128)).toBe(true)
  })
})

describe('seeThrough: whether a drawing shows through an element', () => {
  afterEach(() => { document.body.innerHTML = '' })
  it('an empty, unpainted box is see-through; one with text, a fill, a border or an image is not', () => {
    document.body.innerHTML = `<div id="host"></div><div id="empty"><span id="t">words</span></div>
      <div id="fill" style="background-color: rgb(255, 255, 255)"></div><div id="line" style="border: 1px solid rgb(0, 0, 0)"></div>
      <img id="img" alt="">`
    const host = document.getElementById('host')!, $ = (id: string) => document.getElementById(id)!
    expect(seeThrough($('empty'), host)).toBe(true)
    expect(seeThrough($('t'), host)).toBe(false)
    expect(seeThrough($('fill'), host)).toBe(false)
    expect(seeThrough($('line'), host)).toBe(false)
    expect(seeThrough($('img'), host)).toBe(false)
  })
  it('the page behind a drawing (anything holding it) is see-through', () => {
    document.body.innerHTML = '<main id="m" style="background-color: rgb(250, 250, 247)"><div id="host"></div></main>'
    expect(seeThrough(document.getElementById('m')!, document.getElementById('host')!)).toBe(true)
  })
})

describe('overDrawings: the page\'s own elements over a drawing', () => {
  afterEach(() => { document.body.innerHTML = '' })
  it('finds them by hit tests across the drawing, and can do it a band of rows at a time', async () => {
    const { overDrawings } = await import('./inkMap')
    document.body.innerHTML = '<div id="host"></div><h1 id="t">Title</h1>'
    const host = document.getElementById('host')!, t = document.getElementById('t')!
    host.getBoundingClientRect = () => ({ left: 0, top: 0, right: 200, bottom: 200, width: 200, height: 200, x: 0, y: 0, toJSON() {} })
    const hit: number[] = []
    document.elementFromPoint = (x: number, y: number) => { hit.push(y); return y < 40 ? t : host }
    expect(overDrawings([host])).toEqual([t])
    const all = new Set(hit); hit.length = 0
    expect(overDrawings([host], { of: 4, k: 2 })).toEqual([]) // rows from y = 50: below the title
    expect(new Set(hit).size).toBeLessThan(all.size / 3) // a quarter of the rows
  })
})
