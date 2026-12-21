/**
 * The ink that spreads out of the dark-mode switch: a metaball field (each blob adds r²/d², the ink is where the sum
 * passes 1), so the body, the lumps on its rim and the droplets it throws merge and pull apart like a liquid. Each
 * frame is computed outright from k (0..1 through the spread) and the time, and traced on a grid into one outline
 * for a CSS clip-path.
 *
 * It wells up slowly at the knob, then floods: the body grows with k^2.6. Droplets are thrown out of the rim
 * towards points on the page, and the body catches them up.
 */
export type InkFrame = {
  /** the outline, as SVG path data for clip-path: path(...); never empty */
  d: string
  /** the share of the page inked, 0..1 */
  coverage: number
  /** the whole page is inked */
  full: boolean
  /** the outline's length, roughly, px */
  edge: number
}
export type InkOpts = { origin: [number, number]; width: number; height: number; rnd?: () => number; cell?: number }

const TAU = Math.PI * 2
/** the rim's lumps never grow past this, so a page-sized body still has a lumpy edge rather than a few huge bulges */
const LOBE_MAX = 120
/** an outline that hides everything: what a frame draws before any grid point is inked */
const NOTHING = 'M0 0Z'
/** a field this strong is deep inside the ink: the sum stops there */
const DEEP = 4

export function createInk({ origin: o, width: W, height: H, rnd = Math.random, cell }: InkOpts) {
  const C = cell ?? (W * H > 1_000_000 ? 8 : 6)
  const far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot(x - o[0], y - o[1])))
  // lumps round the rim, each breathing at its own pace
  const lobes = Array.from({ length: 30 }, (_, i) => ({ a: (i / 30) * TAU + (rnd() - 0.5) * 0.2, s: 0.16 + rnd() * 0.16, ph: rnd() * TAU, f: 2 + rnd() * 3, out: 0.93 + rnd() * 0.14 }))
  // droplets, each aimed at a point on the page: thrown in the first half, caught up by the body later
  const drops = Array.from({ length: 26 }, () => {
    const a = Math.atan2(rnd() * H - o[1], rnd() * W - o[0])
    return { a: a + (rnd() - 0.5) * 0.2, tl: rnd() * 0.5, v: 0.16 + rnd() * 0.28, r: 8 + rnd() * 14 }
  })
  const cols = Math.ceil(W / C) + 1, rows = Math.ceil(H / C) + 1, v = new Float32Array(cols * rows), w = new Float32Array(cols * rows), mk = new Uint8Array(cols * rows)
  const bx = new Float32Array(1 + lobes.length + drops.length), by = new Float32Array(bx.length), br2 = new Float32Array(bx.length)

  /**
   * `mask`, one byte per grid point (row by row, cols × rows): points over parts of the page that show their own new
   * theme where the ink is (a switched piece, a drawing that renders both). The outline leaves them out, so the lens
   * never recolours them a second time. The field, `touches`, coverage and `full` still see the ink there.
   */
  /**
   * An inked point turned outside: mirrored, so the edge between it and an inked neighbour falls halfway, where the
   * edge of the complementary outline (`within`) falls too. The two lenses then meet without a gap or an overlap.
   */
  const out = (x: number) => (x >= 0 ? -x - 1e-6 : x)
  function frame(k: number, sec: number, mask?: Uint8Array | (() => Uint8Array | undefined)): InkFrame {
    k = Math.min(1, Math.max(0, k))
    const R = 16 + far * 1.12 * Math.pow(k, 2.6)
    let n = 0
    const blob = (x: number, y: number, r: number) => { bx[n] = x; by[n] = y; br2[n] = r * r; n++ }
    blob(o[0], o[1], R)
    for (const l of lobes) {
      const r = Math.min(LOBE_MAX, R * l.s) * (0.75 + 0.35 * Math.sin(l.ph + sec * l.f)), d = R * l.out
      blob(o[0] + Math.cos(l.a) * d, o[1] + Math.sin(l.a) * d, r)
    }
    for (const dr of drops) {
      if (k < dr.tl) continue
      const u = (k - dr.tl) / (1 - dr.tl), d = R * 0.95 + far * dr.v * Math.sin((Math.min(1, u * 1.6) * Math.PI) / 2)
      // a drop leaving the rim swells out of it, then flies on a little smaller
      blob(o[0] + Math.cos(dr.a) * d, o[1] + Math.sin(dr.a) * d, dr.r * (u < 0.15 ? 0.6 + u * 2.7 : 1 - u * 0.3))
    }
    let inside = 0
    for (let j = 0; j < rows; j++) {
      const y = j * C
      for (let i = 0; i < cols; i++) {
        const x = i * C
        // deep inside, the sum need go no further: nothing reads the field past DEEP (the outline only needs where it
        // crosses 1, the drawings' split saturates well before), and most of the page is that deep for most of the spread
        let f = 0
        for (let b = 0; b < n && f < DEEP; b++) { const dx = x - bx[b], dy = y - by[b]; f += br2[b] / (dx * dx + dy * dy + 1e-3) }
        v[j * cols + i] = f - 1
        if (f >= 1) inside++
      }
    }
    // what gets traced: the field, with the masked points turned outside (a mask may be worked out from the field)
    if (typeof mask === 'function') mask = mask()
    for (let p = 0; p < v.length; p++) { mk[p] = mask && mask[p] ? 1 : 0; w[p] = mk[p] ? out(v[p]) : v[p] }
    const { d, edge } = trace()
    const total = cols * rows
    return { d, coverage: inside / total, full: inside === total, edge }
  }
  /** trace `w` (the field, some points pushed outside): the outline as path data, and its length */
  function trace(): { d: string; edge: number } {
  // runs of wholly inked cells as strips, edge cells as polygons cut where the field crosses 1; every piece
  // wound the same way, so the outline fills as one shape
  const parts: string[] = []
  let edge = 0
  const P = (x: number, y: number) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`
  const q = [0, 0, 0, 0], cx = [0, 0, 0, 0], cy = [0, 0, 0, 0], ix = [0, 0, 0, 0]
  for (let j = 0; j < rows - 1; j++) {
    let run = -1
    for (let i = 0; i < cols; i++) {
      const last = i === cols - 1
      if (!last) {
        ix[0] = j * cols + i; ix[1] = ix[0] + 1; ix[2] = ix[1] + cols; ix[3] = ix[0] + cols
        q[0] = w[ix[0]]; q[1] = w[ix[1]]; q[2] = w[ix[2]]; q[3] = w[ix[3]]
      }
      const full = !last && q[0] >= 0 && q[1] >= 0 && q[2] >= 0 && q[3] >= 0
      if (full) { if (run < 0) run = i; continue }
      if (run >= 0) { parts.push(`M${run * C} ${j * C}H${i * C}V${(j + 1) * C}H${run * C}Z`); run = -1 }
      if (last || (q[0] < 0 && q[1] < 0 && q[2] < 0 && q[3] < 0)) continue
      cx[0] = cx[3] = i * C; cx[1] = cx[2] = (i + 1) * C; cy[0] = cy[1] = j * C; cy[2] = cy[3] = (j + 1) * C
      const pts: string[] = []
      for (let c = 0; c < 4; c++) {
        const m = (c + 1) % 4
        if (q[c] >= 0) pts.push(P(cx[c], cy[c]))
        if (q[c] >= 0 !== q[m] >= 0) {
          // between a masked point and an unmasked one, both inked: halfway exactly, on a whole pixel, where the other
          // lens's outline meets it; side by side, two soft edges would leave a faint line
          const a = ix[c], b = ix[m], t = mk[a] !== mk[b] && v[a] >= 0 && v[b] >= 0 ? 0.5 : q[c] / (q[c] - q[m])
          pts.push(P(cx[c] + (cx[m] - cx[c]) * t, cy[c] + (cy[m] - cy[c]) * t))
        }
      }
      if (pts.length > 2) { parts.push('M' + pts.join('L') + 'Z'); edge += C }
    }
  }
    return { d: parts.length ? parts.join('') : NOTHING, edge }
  }
  /** the last frame's ink, only over the points marked in `keep`: the outline as path data */
  function within(keep: Uint8Array): string {
    for (let p = 0; p < v.length; p++) { mk[p] = keep[p] ? 0 : 1; w[p] = mk[p] ? out(v[p]) : v[p] }
    return trace().d
  }
  /**
   * Whether the last frame's ink reaches into the box (viewport px): any grid point in it, or the nearest ones round a
   * box smaller than a cell, is inked.
   */
  function touches(x0: number, y0: number, x1: number, y1: number): boolean {
    const i0 = Math.max(0, Math.floor(x0 / C)), i1 = Math.min(cols - 1, Math.ceil(x1 / C))
    const j0 = Math.max(0, Math.floor(y0 / C)), j1 = Math.min(rows - 1, Math.ceil(y1 / C))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (v[j * cols + i] >= 0) return true
    return false
  }
  /** the last frame's field at each grid point, row by row: inked where ≥ 0 (no mask applied) */
  return { frame, touches, within, field: v as Float32Array, grid: { C, cols, rows } }
}
