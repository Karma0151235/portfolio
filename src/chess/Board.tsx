'use client'
import type { PieceSymbol, Square } from 'chess.js'
import { useMemo, useRef, useState } from 'react'
import { NAMES, reach, type Position } from './game'
import { Piece } from './pieces'
import styles from './chess.module.css'

const FILES = 'abcdefgh'
export type Arrow = { uci: string; weight: number; tone: 'ink' | 'red' }

/**
 * The board. Press a piece then a square, drag it, or use the arrow keys and Enter. `mine`: the side that may move
 * now, or null when it is not the visitor's turn.
 */
export function Board({ pos, flip, mine, arrows, onMove }: { pos: Position; flip: boolean; mine: 'w' | 'b' | null; arrows: Arrow[]; onMove(uci: string): void }) {
  const [picked, setPicked] = useState<{ sq: Square; fen: string } | null>(null)
  const [focus, setFocus] = useState<Square>(flip ? 'e7' : 'e2')
  const [asking, setAsking] = useState<{ from: Square; to: Square; fen: string } | null>(null)
  const [drag, setDrag] = useState<{ sq: Square; x: number; y: number } | null>(null)
  const el = useRef<HTMLDivElement>(null), press = useRef<{ sq: Square; x: number; y: number; moved: boolean; was: boolean } | null>(null)

  const from = picked && picked.fen === pos.fen && mine ? picked.sq : null, promoting = asking && asking.fen === pos.fen ? asking : null
  const goes = useMemo(() => (from ? reach(pos.fen, from) : new Map<Square, boolean>()), [from, pos.fen])
  const on = useMemo(() => new Map(pos.men.map((m) => [m.sq, m])), [pos])
  const xy = (sq: Square): [number, number] => { const f = FILES.indexOf(sq[0]), r = Number(sq[1]) - 1; return flip ? [7 - f, r] : [f, 7 - r] }
  const sqAt = (x: number, y: number) => `${FILES[flip ? 7 - x : x]}${flip ? y + 1 : 8 - y}` as Square

  const go = (a: Square, to: Square) => {
    if (reach(pos.fen, a).get(to)) setAsking({ from: a, to, fen: pos.fen }); else onMove(a + to)
    setPicked(null)
  }
  const press1 = (sq: Square) => {
    if (from && goes.has(sq)) { go(from, sq); return }
    const m = on.get(sq)
    setPicked(m && m.color === mine && sq !== from ? { sq, fen: pos.fen } : null)
  }
  const under = (e: React.PointerEvent): Square | null => {
    const b = el.current!.getBoundingClientRect(), x = Math.floor(((e.clientX - b.left) / b.width) * 8), y = Math.floor(((e.clientY - b.top) / b.height) * 8)
    return x >= 0 && x < 8 && y >= 0 && y < 8 ? sqAt(x, y) : null
  }
  const down = (e: React.PointerEvent) => {
    const sq = under(e)
    if (!sq || e.button || promoting) return
    const m = on.get(sq)
    press.current = null
    if (!m || m.color !== mine) return
    press.current = { sq, x: e.clientX, y: e.clientY, moved: false, was: from === sq }
    if (from !== sq) setPicked({ sq, fen: pos.fen })
    el.current!.setPointerCapture(e.pointerId)
  }
  const move = (e: React.PointerEvent) => {
    const p = press.current
    if (!p || (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6)) return
    p.moved = true
    const b = el.current!.getBoundingClientRect()
    setDrag({ sq: p.sq, x: ((e.clientX - b.left) / b.width) * 8 - 0.5, y: ((e.clientY - b.top) / b.height) * 8 - 0.5 })
  }
  const up = (e: React.PointerEvent) => {
    const p = press.current; press.current = null; setDrag(null)
    if (!p) { const sq = under(e); if (sq && !promoting) press1(sq); return }
    if (p.moved) { const to = under(e); if (to && reach(pos.fen, p.sq).has(to)) go(p.sq, to); else setPicked(null) }
    else if (p.was) setPicked(null)
  }
  const key = (e: React.KeyboardEvent) => {
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]
    if (e.key === 'Escape' && from) { e.stopPropagation(); setPicked(null) }
    if (!d) return
    e.preventDefault()
    const [x, y] = xy(focus), to = sqAt(Math.max(0, Math.min(7, x + d[0])), Math.max(0, Math.min(7, y + d[1])))
    setFocus(to); el.current!.querySelector<HTMLElement>(`[data-sq="${to}"]`)?.focus()
  }

  return (
    <div className={styles.frame}>
      <div ref={el} className={styles.board} role="group" aria-label="Chessboard" data-live={mine ? '' : undefined} onKeyDown={key}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { press.current = null; setDrag(null) }}>
        {Array.from({ length: 64 }, (_, i) => {
          const x = i % 8, y = i >> 3, sq = sqAt(x, y), m = on.get(sq)
          return (
            <button key={i} type="button" data-sq={sq} tabIndex={sq === focus ? 0 : -1} className={styles.sq} data-dark={(x + y) % 2 ? '' : undefined}
              data-last={pos.last && (pos.last.from === sq || pos.last.to === sq) ? '' : undefined} data-from={from === sq ? '' : undefined}
              data-go={goes.has(sq) ? (m ? 'take' : 'go') : undefined} data-check={pos.check === sq ? '' : undefined}
              aria-label={`${sq}${m ? `, ${m.color === 'w' ? 'white' : 'black'} ${NAMES[m.type]}` : ''}${from === sq ? ', picked up' : goes.has(sq) ? ', can move here' : ''}`}
              onFocus={() => setFocus(sq)} onClick={(e) => { if (e.detail === 0) press1(sq) /* from the keyboard; the pointer is handled above */ }}>
              {y === 7 && <i data-file="">{sq[0]}</i>}{x === 0 && <i>{sq[1]}</i>}
            </button>
          )
        })}
        {pos.men.toSorted((a, b) => (a.id < b.id ? -1 : 1)).map((m) => {
          const held = drag?.sq === m.sq, [x, y] = held ? [drag.x, drag.y] : xy(m.sq)
          return <div key={m.id} className={styles.man} data-held={held || undefined} style={{ transform: `translate(${x * 100}%, ${y * 100}%)` }}><Piece type={m.type} color={m.color} /></div>
        })}
        <svg className={styles.arrows} viewBox="0 0 8 8" aria-hidden="true">
          {arrows.map((a) => {
            const [x1, y1] = xy(a.uci.slice(0, 2) as Square), [x2, y2] = xy(a.uci.slice(2, 4) as Square), l = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / l, uy = (y2 - y1) / l
            const ex = x2 + 0.5 - ux * 0.22, ey = y2 + 0.5 - uy * 0.22, w = 0.03 + a.weight * 0.09, h = 0.13 + a.weight * 0.13
            return (
              <g key={a.uci} data-tone={a.tone} style={{ opacity: 0.3 + a.weight * 0.6 }}>
                <path d={`M${x1 + 0.5 + ux * 0.3} ${y1 + 0.5 + uy * 0.3}L${ex - ux * h} ${ey - uy * h}`} strokeWidth={w} />
                <path data-head="" d={`M${ex} ${ey}L${ex - ux * h * 1.5 - uy * h * 0.8} ${ey - uy * h * 1.5 + ux * h * 0.8}L${ex - ux * h * 1.5 + uy * h * 0.8} ${ey - uy * h * 1.5 - ux * h * 0.8}Z`} />
              </g>
            )
          })}
        </svg>
      </div>
      {promoting && mine && (
        <div className={styles.promote} role="dialog" aria-label="Promote the pawn to" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setAsking(null) } }}>
          {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((t, i) => (
            <button key={t} type="button" autoFocus={!i} aria-label={NAMES[t]} onClick={() => { setAsking(null); onMove(promoting.from + promoting.to + t) }}><Piece type={t} color={mine} /></button>
          ))}
        </div>
      )}
    </div>
  )
}
