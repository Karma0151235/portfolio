'use client'
import { useEffect, useRef, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from 'react'
import { piano } from '@/ui/piano'
import { swell } from '@/ui/sound'
import styles from './songschool.module.css'

const W = 300, TOP = 12, BOTTOM = 128, LEFT = 10, RIGHT = 290
const SLATS = 7
const PITCH = (BOTTOM - TOP) / SLATS
/** the pipes behind the shutters: a flat of organ pipes, tallest in the middle */
const PIPES = Array.from({ length: 15 }, (_, i) => {
  const k = Math.abs(i - 7) / 7
  return { x: 26 + i * 17.4, h: 96 - k * 52 }
})

/**
 * Volume as a cathedral organ sets it: a swell box. The pipes stand behind wooden shutters; open them and the
 * sound comes out, louder and brighter. Drag the shutters (up or right opens), or use the arrow keys; shut is silent.
 * The pipes light as the notes they'd play sound.
 */
export function Swell() {
  const v = useSyncExternalStore(swell.subscribe, swell.shown, () => 0)
  const drag = useRef<{ x: number; y: number; v: number; moved: boolean } | null>(null)
  const pipes = useRef<(SVGRectElement | null)[]>([])

  useEffect(() => piano.onNote((melody) => {
    if (!melody || swell.shown() === 0) return
    const el = pipes.current[Math.floor(Math.random() * PIPES.length)]
    if (!el) return
    el.classList.add(styles.lit)
    window.setTimeout(() => el.classList.remove(styles.lit), 380)
  }), [])

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, v: swell.shown(), moved: false }
  }
  const onMove = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dy = d.y - e.clientY, dx = e.clientX - d.x
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true
    if (d.moved) swell.set(d.v + dy / 120 + dx / 240)
  }
  const onUp = () => {
    const d = drag.current
    drag.current = null
    // a plain click opens a shut box to where it was left
    if (d && !d.moved && swell.shown() === 0) swell.set(swell.level())
  }
  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowUp: 0.1, ArrowRight: 0.1, ArrowDown: -0.1, ArrowLeft: -0.1, PageUp: 0.25, PageDown: -0.25 }[e.key]
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : step === undefined ? undefined : v + step
    if (next === undefined) return
    e.preventDefault()
    swell.set(next)
  }

  // how much of each slat still faces you: a full wall when shut, thin edges wide open; the gaps grow evenly with the level
  const open = 1 - v * 0.88
  const pct = Math.round(v * 100)
  return (
    <div className={styles.swell}>
      <svg
        viewBox={`0 0 ${W} 140`} className={styles.box}
        role="slider" tabIndex={0} aria-label="Music volume (swell box)"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={pct ? `shutters ${pct}% open` : 'shut, silent'}
        onKeyDown={onKey} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
      >
        <rect x={LEFT} y={TOP - 4} width={RIGHT - LEFT} height={BOTTOM - TOP + 8} className={styles.frame} />
        {PIPES.map((p, i) => (
          <g key={i}>
            <rect ref={(el) => { pipes.current[i] = el }} x={p.x} y={BOTTOM - p.h} width={9} height={p.h} rx={1} className={styles.pipe} />
            <line x1={p.x + 2} x2={p.x + 7} y1={BOTTOM - p.h * 0.32} y2={BOTTOM - p.h * 0.32} className={styles.mouth} />
          </g>
        ))}
        {Array.from({ length: SLATS }, (_, i) => {
          const cy = TOP + PITCH * (i + 0.5)
          return (
            <g key={i}>
              <rect x={LEFT + 2} y={cy - PITCH / 2 - 0.5} width={RIGHT - LEFT - 4} height={PITCH + 1}
                className={styles.slat} style={{ transform: `scaleY(${open.toFixed(3)})` }} />
              <circle cx={LEFT + 6} cy={cy} r={1.4} className={styles.pivot} />
            </g>
          )
        })}
      </svg>
      <div className={styles.swellRead}>
        <span>{pct ? `swell · ${pct}% open` : 'swell · shut'}</span>
        <span className={styles.hint}>drag the shutters open</span>
      </div>
    </div>
  )
}
