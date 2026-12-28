'use client'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { FACETS, facets, flight, PICKUP } from './dove'
import styles from './letter.module.css'

const MS = 2700, CLEAR = 0.62, HANG = 28 // the letter hangs this far under the bird

/** flies once over the page: from its perch at `from`, takes the folded letter from `at` (viewport px), calls `onPickup`, then `onClear` once it has climbed off the sheet, and leaves */
export function Dove({ from, at, onPickup, onClear, onGone }: { from: [number, number]; at: [number, number]; onPickup(): void; onClear(): void; onGone(): void }) {
  const bird = useRef<SVGGElement>(null), letter = useRef<SVGGElement>(null)
  const cb = useRef({ onPickup, onClear, onGone })
  useEffect(() => { cb.current = { onPickup, onClear, onGone } })
  const [ax, ay] = at, [fx, fy] = from
  useEffect(() => {
    const faces = [...bird.current!.children] as SVGPathElement[], small = window.innerWidth < 640
    const t0 = performance.now(), to: [number, number] = [ax, ay - HANG], start: [number, number] = [fx, fy]
    let raf = 0, took = false, clear = false
    const draw = () => {
      const s = (performance.now() - t0) / 1000, t = Math.min(1, (s * 1000) / MS), w = window.innerWidth, h = window.innerHeight
      const p = flight(t, start, to, w, h), q = flight(Math.min(1, t + 0.012), start, to, w, h)
      const climb = t > 0.98 ? 0.5 : Math.atan2(p[1] - q[1], Math.max(1, q[0] - p[0]))
      // it glides in, brakes at the letter, then beats hard to climb away
      const near = Math.exp(-(((t - PICKUP) / 0.13) ** 2)), beat = s * (t < PICKUP ? 13 : 17), swing = 0.42 + 0.3 * near + (t > PICKUP ? 0.18 : 0)
      const flap = 0.22 + Math.sin(beat) * swing, tip = 0.1 + Math.sin(beat - 0.8) * swing * 1.35
      facets(p[0], p[1] - Math.sin(beat) * 2.5, SIZE * (small ? 1 : 1 + 0.35 * Math.min(1, t * 4)), flap, tip, -0.5, Math.max(-0.7, Math.min(0.75, climb * 0.7))).forEach((f, i) => {
        faces[i].setAttribute('d', f.d); faces[i].style.setProperty('--shade', `${Math.round(2 + f.shade * 44)}%`)
      })
      if (!took && t >= PICKUP) { took = true; cb.current.onPickup() }
      if (!clear && t >= CLEAR) { clear = true; cb.current.onClear() }
      const held = took ? p : to
      letter.current!.setAttribute('transform', `translate(${held[0].toFixed(1)} ${(held[1] + HANG).toFixed(1)}) rotate(${took ? (Math.sin(s * 5) * 7 - 8 * Math.min(1, (t - PICKUP) * 8)).toFixed(1) : 0})`)
      if (t < 1) raf = requestAnimationFrame(draw)
      else cb.current.onGone()
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [ax, ay, fx, fy])
  return createPortal(
    <svg className={styles.sky} aria-hidden="true" data-dove>
      <g ref={letter}><g className={styles.folded}>
        <rect x="-17" y="-10" width="34" height="22" rx="1.5" /><path d="M-17 -9 L0 3 L17 -9" /><circle cx="0" cy="3" r="3.6" />
      </g></g>
      <g ref={bird}>{Array.from({ length: FACETS }, (_, i) => <path key={i} className={styles.facet} />)}</g>
    </svg>, document.body)
}

export const SIZE = 9
const REST = [0.95, 1.2] as const // its wings, half up, as it waits

/**
 * The sheet on the edge of the form. It folds itself into the dove as the letter is written (`fold`, 0 to 1), and
 * stirs at each key (`stir` counts them). It only draws while something is moving.
 */
export function Perched({ fold, stir, reduced }: { fold: number; stir: number; reduced: boolean }) {
  const svg = useRef<SVGSVGElement>(null), now = useRef({ fold: 0, lift: 0, seen: 0 }), want = useRef({ fold, stir })
  useEffect(() => {
    want.current = { fold, stir }
    const s = now.current, paths = [...svg.current!.children] as SVGPathElement[]
    if (stir !== s.seen) { s.seen = stir; s.lift = Math.min(1, s.lift + 0.55) }
    let raf = 0, last = performance.now()
    const draw = () => {
      const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000), w = want.current; last = t
      s.fold = reduced ? w.fold : s.fold + (w.fold - s.fold) * (1 - Math.exp(-dt * 5)); s.lift *= Math.exp(-dt * 7)
      const beat = reduced ? 0 : Math.sin(t / 45) * s.lift * 0.3
      facets(54, 46 - (reduced ? 0 : s.lift * 2.5), SIZE, REST[0] + beat, REST[1] + beat * 1.5, -0.5, 0.08 * s.fold, s.fold).forEach((f, i) => {
        paths[i].setAttribute('d', f.d); paths[i].style.setProperty('--shade', `${Math.round(2 + f.shade * 44)}%`)
      })
      if (!reduced && (Math.abs(w.fold - s.fold) > 0.002 || s.lift > 0.01)) raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [fold, stir, reduced])
  return <svg ref={svg} className={styles.perched} viewBox="0 0 108 72" aria-hidden="true">{Array.from({ length: FACETS }, (_, i) => <path key={i} className={styles.facet} />)}</svg>
}

/** what the dove leaves behind, for the thank-you card: an olive sprig, drawn in stroke by stroke as the hello's figure is */
const LEAVES: [number, number, number][] = [[34, 71, -98], [47, 64, 28], [60, 57, -92], [74, 50, 34], [88, 42, -84], [102, 35, 40], [116, 27, -20]]
export function Sprig() {
  return (
    <svg viewBox="0 0 160 96" aria-hidden="true">
      <path d="M20 80 C48 66 84 48 118 26" pathLength={1} style={{ '--k': 0 } as React.CSSProperties} />
      {LEAVES.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}><path d="M0 0 C7 -8 19 -8 27 0 C19 6 7 6 0 0 M3 0 H20" pathLength={1} style={{ '--k': 1 + i * 0.4 } as React.CSSProperties} /></g>
      ))}
      <circle cx="68" cy="65" r="4" pathLength={1} style={{ '--k': 4 } as React.CSSProperties} />
    </svg>
  )
}
