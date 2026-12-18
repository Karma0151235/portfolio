'use client'
import { createContext, useContext, useEffect, useMemo, useRef } from 'react'
import type { OrthographicCamera, Scene, Group, WebGLRenderer } from 'three'
import { computeProgress } from './progress'
import { hasWebGL, webGLFailed } from './hasWebGL'
import type { Theme } from '@/ui/theme'
import { recolor } from './theme3d'
import { inkPass } from './inkPass'

export type FigureHandle = {
  el: HTMLElement
  /** element whose scroll position drives progress; defaults to el */
  track?: HTMLElement | null
  /** a window the drawing is cut to (a sticky stage the figures slide through) */
  clip?: HTMLElement | null
  scene: Scene
  cam: OrthographicCamera
  root: Group
  frustum: number
  lookY: number
  reduced: boolean
  update(p: number, t: number): void
  place(w: number, h: number, p: number): void
  /** the finished drawing's extent in the camera's view (relative to where it looks); with `insets`, the camera frames it */
  extent?: Extent
  /** room kept clear around the drawing (for its labels), in px */
  insets?(w: number, h: number): Insets
}
export type Extent = { x0: number; x1: number; y0: number; y1: number }
/** what a drawing must leave free: whole bands at each edge, and (optionally) the labels' own boxes, which a drawing may
 * grow past the bands to reach as long as it doesn't touch them */
export type Insets = { t: number; r: number; b: number; l: number; blocks?: { x: number; y: number; w: number; h: number }[] }

/**
 * The camera's window for a drawing: its extent fitted into the box left inside `ins`, never zoomed in past 2.2× the
 * figure's own frustum (so a small drawing doesn't swell). Without an extent, the frustum alone, centred.
 */
export function frameDrawing(w: number, h: number, frustum: number, ext?: Extent, ins?: Insets) {
  const a = w / h, fr = frustum * Math.max(1, 1.15 / a) // portrait boxes: zoom out so the drawing keeps its width
  if (!ext || !ins) return { left: (-fr * a) / 2, right: (fr * a) / 2, top: fr / 2, bottom: -fr / 2 }
  const ew = (ext.x1 - ext.x0) * 1.06, eh = (ext.y1 - ext.y0) * 1.06 // a little air, and room for the sway
  const cap = fr / h / 2.2 // world units per px: never zoomed in further than this
  const cx = (ext.x0 + ext.x1) / 2, cy = (ext.y0 + ext.y1) / 2
  const fit = (t: number, r: number, b: number, l: number) => {
    const sw = Math.max(40, w - l - r), sh = Math.max(40, h - t - b)
    return { s: Math.max(ew / sw, eh / sh, cap), mx: l + sw / 2, my: t + sh / 2 }
  }
  // the safe framing: between the label bands
  let best = fit(ins.t, ins.r, ins.b, ins.l)
  // labels usually sit off to the sides, so the drawing may grow into the bands' middle, up to just short of any label
  if (ins.blocks?.length) {
    const open = fit(36, 20, 36, 20), AIR = 16
    const clear = (s: number) => {
      const hw = ew / s / 2, hh = eh / s / 2
      return ins.blocks!.every((k) => open.mx + hw + AIR <= k.x || open.mx - hw - AIR >= k.x + k.w || open.my + hh + AIR <= k.y || open.my - hh - AIR >= k.y + k.h)
    }
    if (open.s < best.s) {
      let lo = open.s, hi = best.s
      if (clear(lo)) hi = lo
      else for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (clear(m)) hi = m; else lo = m }
      if (hi < best.s * 0.97 && clear(hi)) best = { s: hi, mx: open.mx, my: open.my }
    }
  }
  const left = cx - best.mx * best.s, top = cy + best.my * best.s
  return { left, right: left + w * best.s, top, bottom: top - h * best.s }
}

type Registry = { add(h: FigureHandle): () => void }
const StageCtx = createContext<Registry | null>(null)
export const useSketchStage = () => useContext(StageCtx)

/**
 * One fixed, transparent canvas for every figure on the site, drawn with scissor viewports. It lives in the root layout
 * and outlives page changes: a fresh full-screen WebGL canvas shows black for its first frames, which flashed through
 * every transition into a page with drawings. WebGL starts when the first figure registers, so pages without drawings
 * never load it; with no figure on the page the canvas is hidden and idle. A stage inside another passes through.
 */
export function SketchStage({ children }: { children: React.ReactNode }) {
  const outer = useContext(StageCtx)
  if (outer) return <>{children}</>
  return <RootStage>{children}</RootStage>
}

function RootStage({ children }: { children: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const figures = useRef(new Set<FigureHandle>())
  const wake = useRef<() => void>(() => {})
  const registry = useMemo<Registry>(() => ({
    add(h) { figures.current.add(h); wake.current(); return () => { figures.current.delete(h) } },
  }), [])

  useEffect(() => {
    const cv = canvas.current
    if (!cv || !hasWebGL()) return
    let renderer: WebGLRenderer | null = null, raf = 0, gone = false, started = false
    const start = () => {
      if (started || !figures.current.size) return
      started = true
    // three.js arrives beside the page; the drawings start once it has
    void import('three').then(({ WebGLRenderer, PCFShadowMap }) => {
    if (gone) return
    try { renderer = new WebGLRenderer({ canvas: cv, antialias: true, alpha: true, stencil: true }) } catch { webGLFailed(); return }
    const r3 = renderer, ink = inkPass(r3)
    r3.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    r3.shadowMap.enabled = true
    r3.shadowMap.type = PCFShadowMap
    const compiled = new WeakMap<FigureHandle, boolean>()
    // the theme each figure was last coloured for
    const coloured = new WeakMap<FigureHandle, Theme>()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden) return
      // while the next page is held back to be drawn, don't draw either: every frame drawn here makes the browser show the
      // page as it stands, which is half-drawn (black) until then
      if (document.documentElement.dataset.slide?.startsWith('hold')) return
      // size from the canvas box itself so mobile URL-bar changes can't skew the viewport mapping
      const W = cv.clientWidth, H = cv.clientHeight, pr = r3.getPixelRatio()
      if (!figures.current.size) { if (cv.style.visibility !== 'hidden') cv.style.visibility = 'hidden'; return } // idle between pages
      if (cv.width !== Math.floor(W * pr) || cv.height !== Math.floor(H * pr)) r3.setSize(W, H, false)
      r3.setScissorTest(false); r3.clear(); r3.setScissorTest(true)
      let drew = false
      const t = now / 1000
      for (const f of figures.current) {
        const r = f.el.getBoundingClientRect()
        if (r.bottom < 0 || r.top > H || r.width === 0) continue
        // the part of the figure inside its window, if it has one
        let sl = r.left, st = r.top, sr = r.right, sb = r.bottom
        if (f.clip) { const c = f.clip.getBoundingClientRect(); sl = Math.max(sl, c.left); st = Math.max(st, c.top); sr = Math.min(sr, c.right); sb = Math.min(sb, c.bottom) }
        if (sr - sl < 1 || sb - st < 1) continue
        // each drawing's shaders compile in parallel the first time it comes into view; it draws once they're ready
        if (!compiled.has(f)) { compiled.set(f, false); r3.compileAsync(f.scene, f.cam).catch(() => {}).then(() => compiled.set(f, true)) }
        if (!compiled.get(f)) continue
        const tr = f.track ? f.track.getBoundingClientRect() : r
        const p = f.reduced ? 1 : computeProgress(tr.top, tr.height, H)
        Object.assign(f.cam, frameDrawing(r.width, r.height, f.frustum, f.extent, f.insets?.(r.width, r.height)))
        f.cam.position.set(18, 15, 18); f.cam.lookAt(0, f.lookY, 0); f.cam.updateProjectionMatrix()
        f.update(p, f.reduced ? 0 : t)
        r3.setViewport(r.left, H - r.bottom, r.width, r.height)
        r3.setScissor(sl, H - sb, sr - sl, sb - st)
        ink.draw(f.scene, f.cam, cv, (th: Theme) => { if (coloured.get(f) !== th) { coloured.set(f, th); recolor(f.scene, th) } }, now); drew = true
        f.place(r.width, r.height, p)
      }
      // shown only once something is drawn on it
      if (drew && cv.style.visibility) cv.style.visibility = ''
    }
    raf = requestAnimationFrame(frame)
    })
    }
    wake.current = start
    start()
    return () => { gone = true; wake.current = () => {}; cancelAnimationFrame(raf); renderer?.dispose(); renderer?.forceContextLoss() }
  }, [])

  return (
    <StageCtx.Provider value={registry}>
      {children}
      <canvas ref={canvas} data-stage aria-hidden="true" style={{ visibility: 'hidden', position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }} />
    </StageCtx.Provider>
  )
}
