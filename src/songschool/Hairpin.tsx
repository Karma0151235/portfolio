'use client'
import { useRef, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from 'react'
import { DYNAMICS, dynamic } from '@/ui/sound'
import styles from './songschool.module.css'

const N = DYNAMICS.length - 1
const W = 320, H = 56, X0 = 16, X1 = W - 16, MID = 22
const xOf = (i: number) => X0 + ((X1 - X0) * i) / N

/**
 * How loud, written the way a score writes it: a crescendo hairpin that opens as the music gets louder,
 * with the dynamics under it. Drag along it, click a mark, or use the arrow keys. All the way left is tacet.
 */
export function Hairpin() {
  const i = useSyncExternalStore(dynamic.subscribe, dynamic.shown, () => 0)
  const svg = useRef<SVGSVGElement>(null)
  const dragging = useRef(false)

  const fromPointer = (e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W
    dynamic.set(Math.round(((x - X0) / (X1 - X0)) * N))
  }
  const onKey = (e: KeyboardEvent) => {
    const next = { ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, Home: 0, End: N }[e.key]
    if (next === undefined) return
    e.preventDefault()
    dynamic.set(next)
  }

  // the wedge, opening from a point at the left; the part up to the level is drawn in ink
  const open = (x: number) => ((x - X0) / (X1 - X0)) * 11
  const x = xOf(i)
  return (
    <div className={styles.hairpin}>
      <svg
        ref={svg} viewBox={`0 0 ${W} ${H}`} className={styles.pin}
        role="slider" tabIndex={0} aria-label="Music volume"
        aria-valuemin={0} aria-valuemax={N} aria-valuenow={i} aria-valuetext={DYNAMICS[i].name}
        onKeyDown={onKey}
        onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); fromPointer(e) }}
        onPointerMove={(e) => { if (dragging.current) fromPointer(e) }}
        onPointerUp={() => { dragging.current = false }}
        onPointerCancel={() => { dragging.current = false }}
      >
        <path d={`M${X1},${MID - 11} L${X0},${MID} L${X1},${MID + 11}`} className={styles.pinFaint} />
        {i > 0 && <path d={`M${x},${MID - open(x)} L${X0},${MID} L${x},${MID + open(x)}`} className={styles.pinInk} />}
        {i > 0 && <line x1={x} x2={x} y1={MID - open(x) - 4} y2={MID + open(x) + 4} className={styles.pinMark} />}
        {DYNAMICS.map((d, k) => (
          <text key={d.mark} x={xOf(k)} y={H - 4} className={`${styles.dyn} ${k === i ? styles.dynOn : ''}`} textAnchor={k === 0 ? 'start' : 'middle'}>
            {d.mark}
          </text>
        ))}
      </svg>
    </div>
  )
}
