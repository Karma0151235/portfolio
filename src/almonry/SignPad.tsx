'use client'
import { useRef, useState } from 'react'
import styles from './almonry.module.css'

export type Signature = { lines: number[][]; ratio: number }
const W = 520, H = 190

/** crop the strokes to what was drawn, as shares of its own box */
export function trimmed(lines: number[][]): Signature | null {
  const xs = lines.flatMap((l) => l.filter((_, i) => !(i % 2))), ys = lines.flatMap((l) => l.filter((_, i) => i % 2))
  if (xs.length < 3) return null
  const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(8, Math.max(...xs) - x), h = Math.max(8, Math.max(...ys) - y)
  return { lines: lines.map((l) => l.map((v, i) => (i % 2 ? (v - y) / h : (v - x) / w))), ratio: w / h }
}

export function SignPad({ onPlace, onPicture, onClose }: { onPlace(s: Signature): void; onPicture(): void; onClose(): void }) {
  const [lines, setLines] = useState<number[][]>([]), down = useRef(false)
  const at = (e: React.PointerEvent<SVGSVGElement>) => { const b = e.currentTarget.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H] }
  const s = trimmed(lines)
  return (
    <div className={styles.pad} role="dialog" aria-label="Your signature" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sign here with your mouse or finger"
        onPointerDown={(e) => { e.preventDefault(); down.current = true; e.currentTarget.setPointerCapture(e.pointerId); const p = at(e); setLines((l) => [...l, p]) }}
        onPointerMove={(e) => { if (!down.current) return; const p = at(e); setLines((l) => [...l.slice(0, -1), [...l[l.length - 1], ...p]]) }}
        onPointerUp={() => { down.current = false }} onPointerCancel={() => { down.current = false }}>
        <path data-rule="" d={`M30 ${H - 44}H${W - 30}`} />
        {lines.map((l, i) => <polyline key={i} points={l.join(' ')} />)}
        {!lines.length && <text x={W / 2} y={H / 2}>Sign here</text>}
      </svg>
      <div>
        <button type="button" autoFocus onClick={onClose}>Cancel</button>
        <button type="button" disabled={!lines.length} onClick={() => setLines([])}>Clear</button>
        <button type="button" onClick={onPicture}>Use a picture of it</button>
        <button type="button" data-main="" disabled={!s} onClick={() => s && onPlace(s)}>Put it on the page</button>
      </div>
    </div>
  )
}
