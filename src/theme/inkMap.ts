/**
 * Where, as the ink spreads, the lens recolours the page and where a part shows its own new theme instead.
 *
 * The lens (theme/spread.ts) recolours what's under it with one colour matrix: close for the palette, poor for the
 * 3D drawings and pictures. So those show their real new theme where the ink has reached: a drawing renders both
 * themes and splits them along the ink (sketch/inkPass.ts), a picture or a logo (a "piece") switches whole as the ink
 * touches it. Over both, the lens stays off, or it would recolour them a second time. The page's own text and fills
 * on top of a drawing still take the lens, and the drawing keeps its old theme under them, so they agree.
 */
export type Box = { left: number; top: number; right: number; bottom: number }
export type Grid = { C: number; cols: number; rows: number }

/**
 * The points of the grid inside a box, as index ranges (empty when it misses); `out`, the points round it too, so
 * the outline (which runs close by a masked point) takes in all of the box.
 */
function span(g: Grid, b: Box, out = false) {
  const lo = out ? Math.floor : Math.ceil, hi = out ? Math.ceil : Math.floor
  return {
    i0: Math.max(0, lo(b.left / g.C)), i1: Math.min(g.cols - 1, hi(b.right / g.C)),
    j0: Math.max(0, lo(b.top / g.C)), j1: Math.min(g.rows - 1, hi(b.bottom / g.C)),
  }
}

/**
 * The masks for one frame, one byte per grid point: `veil`, 1 where the lens stays off; `scene`, where the drawings
 * show the new theme (≥ 128: inked, and no page text over the drawing there); `under`, 1 where a drawing shows, so
 * the page behind it takes the lens from beneath the drawing instead. `field` is the ink's (≥ 0:
 * inked); `drawings`, the drawings' boxes; `over`, the page's own text and fills on top of them; `pieces`, the
 * switched pieces.
 */
export function paintMasks(g: Grid, field: Float32Array, drawings: Box[], over: Box[], pieces: Box[], out?: { veil: Uint8Array; scene: Uint8Array; under: Uint8Array }) {
  const n = g.cols * g.rows
  const veil = out?.veil ?? new Uint8Array(n), scene = out?.scene ?? new Uint8Array(n), under = out?.under ?? new Uint8Array(n)
  veil.fill(0); scene.fill(0); under.fill(0)
  for (const d of drawings) {
    const s = span(g, d)
    for (let j = s.j0; j <= s.j1; j++) for (let i = s.i0; i <= s.i1; i++) {
      const p = j * g.cols + i
      veil[p] = 1; under[p] = 1
      // the edge kept soft: a texture filters between points, and the crossing at 128 lands where the ink's does
      scene[p] = Math.max(0, Math.min(255, Math.floor(128 + field[p] * 96)))
    }
  }
  for (const o of over) {
    // a step beyond the box too: elements paint past it (a halo of paper, corner ticks)
    const s = span(g, { left: o.left - g.C, top: o.top - g.C, right: o.right + g.C, bottom: o.bottom + g.C }, true)
    for (let j = s.j0; j <= s.j1; j++) for (let i = s.i0; i <= s.i1; i++) { const p = j * g.cols + i; veil[p] = 0; scene[p] = 0; under[p] = 0 }
  }
  // where a drawing meets a lensed part (text over it, or its own edge), its inked points go wholly new: the texture
  // then crosses halfway between points, exactly where the lens's outline does, with no sliver of the old theme
  for (const d of drawings) {
    const s = span(g, d)
    for (let j = s.j0; j <= s.j1; j++) for (let i = s.i0; i <= s.i1; i++) {
      const p = j * g.cols + i
      if (scene[p] < 128) continue
      const lensed = (ii: number, jj: number) => ii < 0 || jj < 0 || ii >= g.cols || jj >= g.rows || !veil[jj * g.cols + ii]
      if (lensed(i - 1, j) || lensed(i + 1, j) || lensed(i, j - 1) || lensed(i, j + 1)) scene[p] = 255
    }
  }
  for (const b of pieces) {
    const s = span(g, b)
    for (let j = s.j0; j <= s.j1; j++) for (let i = s.i0; i <= s.i1; i++) veil[j * g.cols + i] = 1
  }
  return { veil, scene, under }
}

const SOLID = new Set(['IMG', 'VIDEO', 'INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'svg'])
const clear = (c: string) => c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c)

/**
 * Whether a drawing shows through `el` wherever no child covers it: an element that paints nothing of its own (no
 * text of its own, no fill, border or shadow), or the page behind the drawing (anything holding `host`).
 */
export function seeThrough(el: Element, host: Element): boolean {
  if (el.contains(host)) return true
  if (SOLID.has(el.tagName) || el instanceof SVGElement) return false
  for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent!.trim()) return false
  const cs = getComputedStyle(el)
  if (!clear(cs.backgroundColor) || (cs.backgroundImage && cs.backgroundImage !== 'none')) return false
  if (cs.boxShadow && !/\bnone\b/.test(cs.boxShadow)) return false
  for (const s of ['Top', 'Right', 'Bottom', 'Left'] as const) {
    if (parseFloat(cs.getPropertyValue(`border-${s.toLowerCase()}-width`)) > 0 && cs.getPropertyValue(`border-${s.toLowerCase()}-style`) !== 'none' && !clear(cs.getPropertyValue(`border-${s.toLowerCase()}-color`))) return false
  }
  return true
}

/** how far apart the hit tests are, px: finds anything a drawing's text or chips could be */
const STEP = 20
const PROBE = '* { pointer-events: auto !important } canvas, .ink-veil { pointer-events: none !important }'

/**
 * The page's own elements over (or showing through) each drawing: what the browser hits at points across it, with
 * every element made hittable for the moment and the canvases not, less whatever a drawing shows through. A whole
 * screen costs a few frames' time, so after the first look it can be done a band at a time: `rows`, every `of`-th row
 * from the `k`-th.
 */
export function overDrawings(hosts: Element[], rows?: { of: number; k: number }): Element[] {
  const found = new Set<Element>(), passed = new Set<Element>()
  const st = document.createElement('style')
  st.textContent = PROBE
  document.head.appendChild(st)
  try {
    for (const host of hosts) {
      const r = host.getBoundingClientRect()
      const x0 = Math.max(0, r.left), x1 = Math.min(innerWidth, r.right), y0 = Math.max(0, r.top), y1 = Math.min(innerHeight, r.bottom)
      const of = rows?.of ?? 1, from = y0 + STEP / 2 + (rows?.k ?? 0) * STEP
      for (let y = from; y < y1; y += STEP * of) for (let x = x0 + STEP / 2; x < x1; x += STEP) {
        let e = document.elementFromPoint(x, y)
        if (!e || found.has(e) || passed.has(e)) continue
        if (e instanceof SVGElement && e.ownerSVGElement) e = e.ownerSVGElement
        if (seeThrough(e, host)) passed.add(e); else found.add(e)
      }
    }
  } finally { st.remove() }
  return [...found]
}
