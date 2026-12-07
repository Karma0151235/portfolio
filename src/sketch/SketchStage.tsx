'use client'
import { createContext, useContext, useEffect, useMemo, useRef } from 'react'
import { OrthographicCamera, PCFSoftShadowMap, Scene, Group, WebGLRenderer } from 'three'
import { computeProgress } from './progress'
import { hasWebGL } from './hasWebGL'

export type FigureHandle = {
  el: HTMLElement
  /** element whose scroll position drives progress; defaults to el */
  track?: HTMLElement | null
  scene: Scene
  cam: OrthographicCamera
  root: Group
  frustum: number
  lookY: number
  reduced: boolean
  update(p: number, t: number): void
  place(w: number, h: number, p: number): void
}

type Registry = { add(h: FigureHandle): () => void }
const StageCtx = createContext<Registry | null>(null)
export const useSketchStage = () => useContext(StageCtx)

/** One fixed, transparent canvas for every figure on the page, drawn with scissor viewports. */
export function SketchStage({ children }: { children: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const figures = useRef(new Set<FigureHandle>())
  const registry = useMemo<Registry>(() => ({
    add(h) { figures.current.add(h); return () => { figures.current.delete(h) } },
  }), [])

  useEffect(() => {
    const cv = canvas.current
    if (!cv || !hasWebGL()) return
    let renderer: WebGLRenderer
    try { renderer = new WebGLRenderer({ canvas: cv, antialias: true, alpha: true }) } catch { return }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFSoftShadowMap
    let raf = 0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden) return
      // size from the canvas box itself so mobile URL-bar changes can't skew the viewport mapping
      const W = cv.clientWidth, H = cv.clientHeight, pr = renderer.getPixelRatio()
      if (cv.width !== Math.floor(W * pr) || cv.height !== Math.floor(H * pr)) renderer.setSize(W, H, false)
      renderer.setScissorTest(false); renderer.clear(); renderer.setScissorTest(true)
      const t = now / 1000
      for (const f of figures.current) {
        const r = f.el.getBoundingClientRect()
        if (r.bottom < 0 || r.top > H || r.width === 0) continue
        const tr = f.track ? f.track.getBoundingClientRect() : r
        const p = f.reduced ? 1 : computeProgress(tr.top, tr.height, H)
        const a = r.width / r.height, fr = f.frustum * Math.max(1, 1.15 / a) // portrait boxes: zoom out so the drawing keeps its width
        f.cam.left = (-fr * a) / 2; f.cam.right = (fr * a) / 2
        f.cam.top = fr / 2; f.cam.bottom = -fr / 2
        f.cam.position.set(18, 15, 18); f.cam.lookAt(0, f.lookY, 0); f.cam.updateProjectionMatrix()
        f.update(p, f.reduced ? 0 : t)
        renderer.setViewport(r.left, H - r.bottom, r.width, r.height)
        renderer.setScissor(r.left, H - r.bottom, r.width, r.height)
        renderer.render(f.scene, f.cam)
        f.place(r.width, r.height, p)
      }
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); renderer.dispose(); renderer.forceContextLoss() }
  }, [])

  return (
    <StageCtx.Provider value={registry}>
      {children}
      <canvas ref={canvas} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }} />
    </StageCtx.Provider>
  )
}
