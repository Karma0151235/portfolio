'use client'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { Mesh } from 'three'
import type { FigureSpec } from '@/content/types'
import { useReducedMotion } from '@/ui/useReducedMotion'
import { subscribeNever, webGLServerSnapshot, webGLSnapshot } from './hasWebGL'
import { clamp } from './progress'
import { useSketchStage } from './SketchStage'
import styles from './figure.module.css'

type Chip = { side: 'left' | 'right'; w: number; h: number }
const TOP = 44, BOTTOM = 34, EDGE = 14, GAP = 8, AIR = 18

/**
 * Where each label sits: in a band above or below the drawing, kept to its side, stacked when two would touch, clear
 * of the step counter (top right) and the caption (bottom left). The insets are what the drawing must leave free.
 */
export function bandLayout(w: number, h: number, bands: ('top' | 'bottom')[], chips: Chip[]) {
  const at = chips.map(() => ({ x: 0, y: 0 }))
  const ins = { t: 36, r: 20, b: 36, l: 20 }
  for (const band of ['top', 'bottom'] as const) {
    const idx = chips.map((_, i) => i).filter((i) => bands[i] === band)
    if (!idx.length) continue
    // rows: a left and a right chip share a row when both fit across
    const rows: number[][] = []
    for (const side of ['left', 'right'] as const) {
      idx.filter((i) => chips[i].side === side).forEach((i, k) => {
        const row = rows[k]
        const fits = row && row.length === 1 && chips[row[0]].w + chips[i].w + EDGE * 2 + 16 <= w
        if (fits) row.push(i); else rows.push([i])
      })
    }
    let y = band === 'top' ? TOP : h - BOTTOM
    for (const row of rows) {
      const rh = Math.max(...row.map((i) => chips[i].h))
      if (band === 'bottom') y -= rh
      for (const i of row) at[i] = { x: chips[i].side === 'left' ? EDGE : w - EDGE - chips[i].w, y: band === 'top' ? y : y + rh - chips[i].h }
      if (band === 'top') y += rh + GAP; else y -= GAP
    }
    if (band === 'top') ins.t = y + AIR - GAP; else ins.b = h - y + AIR - GAP
  }
  return { at, insets: ins }
}

type Props = { spec: FigureSpec; seed: number; n: number; track?: React.RefObject<HTMLElement | null>; clip?: React.RefObject<HTMLElement | null>; className?: string }

export function Figure({ spec, seed, n, track, clip, className }: Props) {
  const stage = useSketchStage()
  const reduced = useReducedMotion()
  const el = useRef<HTMLElement>(null)
  const chips = useRef<(HTMLDivElement | null)[]>([])
  const lines = useRef<(SVGLineElement | null)[]>([])
  const dots = useRef<(SVGCircleElement | null)[]>([])
  const gl = useSyncExternalStore(subscribeNever, webGLSnapshot, webGLServerSnapshot)
  const mode: 'pending' | 'gl' | 'static' = gl === null ? 'pending' : gl ? 'gl' : 'static'

  useEffect(() => {
    if (mode !== 'gl' || !stage || !el.current) return
    // three.js and the drawings load beside the page, so the words and links are live before any drawing is
    let remove = () => {}, gone = false, scene: import('three').Scene | null = null
    const host = el.current
    import('./figureScene').then(({ buildFigure }) => {
      if (gone) return
      const f = buildFigure(spec, seed)
      scene = f.scene
      const { root, cam, built, resolve, extent, bands } = f
      const layout = (w: number, h: number) => bandLayout(w, h, bands, spec.labels.map((l, i) => {
        const c = chips.current[i]
        return { side: l.side, w: c?.offsetWidth ?? 0, h: c?.offsetHeight ?? 0 }
      }))
      remove = stage.add({
        el: host, track: track?.current, clip: clip?.current, scene, cam, root, frustum: spec.frustum ?? 15, lookY: built.lookY ?? 1.6, reduced,
        update: built.update,
        extent,
        insets: (w, h) => layout(w, h).insets,
        place(w, h, p) {
          const { at } = layout(w, h)
          spec.labels.forEach((l, i) => {
            const chip = chips.current[i], ln = lines.current[i], dot = dots.current[i]
            if (!chip || !ln || !dot) return
            const pt = resolve(l).clone(); root.localToWorld(pt); pt.project(cam)
            const ax = ((pt.x + 1) / 2) * w, ay = ((1 - pt.y) / 2) * h
            const { x: cx, y: cy } = at[i], cw = chip.offsetWidth, ch = chip.offsetHeight
            const show = clamp((p - (l.showAt ?? 0.45)) / 0.25)
            chip.style.transform = `translate(${cx}px, ${cy}px)`
            chip.style.opacity = String(show)
            // the leader leaves the chip's edge that faces the drawing, as near above or below the point as it can
            const ex = Math.max(cx + 10, Math.min(cx + cw - 10, ax)), ey = bands[i] === 'top' ? cy + ch : cy
            ln.setAttribute('x1', String(ax)); ln.setAttribute('y1', String(ay)); ln.setAttribute('x2', String(ex)); ln.setAttribute('y2', String(ey))
            dot.setAttribute('cx', String(ax)); dot.setAttribute('cy', String(ay))
            ln.style.opacity = String(show * 0.7); dot.style.opacity = String(show)
          })
        },
      })
    })
    return () => {
      gone = true; remove()
      scene?.traverse((o) => { const m = o as Mesh; m.geometry?.dispose?.() })
    }
  }, [mode, stage, spec, seed, reduced, track, clip])

  return (
    <figure ref={el} className={`${styles.viz} ${className ?? ''}`} data-mode={mode}>
      {mode === 'gl' && (
        <>
          <svg className={styles.lead} aria-hidden="true">
            {spec.labels.map((l, i) => (
              <g key={i} style={{ color: l.red ? 'var(--red)' : 'var(--ink)' }}>
                <line ref={(r) => { lines.current[i] = r }} stroke="currentColor" />
                <circle ref={(r) => { dots.current[i] = r }} r={3} fill="currentColor" />
              </g>
            ))}
          </svg>
          {spec.labels.map((l, i) => (
            <div key={i} ref={(r) => { chips.current[i] = r }} className={`${styles.chip} ${l.red ? styles.red : ''}`}>
              <b>{l.value}</b>{l.caption}
            </div>
          ))}
        </>
      )}
      {mode !== 'gl' && (
        <ul className={styles.static}>
          {spec.labels.map((l, i) => (
            <li key={i} className={l.red ? styles.red : ''}><b>{l.value}</b>{l.caption}</li>
          ))}
        </ul>
      )}
      <figcaption className={styles.cap}>FIG. {n} · {spec.caption.toUpperCase()}</figcaption>
    </figure>
  )
}
