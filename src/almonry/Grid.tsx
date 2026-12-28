'use client'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { useEffect, useRef, useState } from 'react'
import { Marks } from './Marks'
import { fieldsOf, type Field } from './open'
import { Sheet } from './Sheet'
import { CSS_FACE, sizeOf, turned, type Page, type Values } from './types'
import styles from './almonry.module.css'

const ICON = {
  turn: 'M12.5 4.5A5.5 5.5 0 1 0 13.5 8M12.8 1.6v3.2H9.6', copy: 'M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3', cut: 'M3 4.5h10M6.5 4.5V2.8h3v1.7M4.3 4.5l.6 8.7h6.2l.6-8.7',
}
export const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 16 16" aria-hidden="true"><path d={d} /></svg>

/** what has been filled in on the page's form, for its small picture */
function Filled({ page, pdf, values }: { page: Page; pdf: PDFDocumentProxy; values: Values }) {
  const [fields, setFields] = useState<Field[]>([]), turn = turned(page.base, page.turn), n = page.n, [w, h] = sizeOf(page)
  useEffect(() => { let on = true; fieldsOf(pdf, n, turn).then((f) => { if (on) setFields(f) }, () => {}); return () => { on = false } }, [pdf, n, turn])
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {fields.map((f, i) => {
        const v = values[f.name]
        if (f.kind === 'check' || f.kind === 'radio') return (f.kind === 'check' ? v === true : v !== undefined && v === f.on) && <path key={i} d={`M${f.x + f.w * 0.2} ${f.y + f.h * 0.5}l${f.w * 0.22} ${f.h * 0.25} ${f.w * 0.4} ${-f.h * 0.5}`} fill="none" stroke="#000000" strokeWidth={1.4} />
        const size = Math.min(f.h * 0.68, 11)
        return v ? <text key={i} x={f.x + 2} y={f.kind === 'lines' ? f.y + size : f.y + f.h / 2 + size * 0.35} fontFamily={CSS_FACE.sans} fontSize={size}>{String(v).split('\n')[0]}</text> : null
      })}
    </svg>
  )
}

/** all the pages at once: press one to work on it, drag to move it, tick several to act on them together */
export function Grid({ pages, pdfs, forms, urls, chosen, onChoose, onOpen, onMove, onTurn, onCopy, onCut }: {
  pages: Page[]; pdfs: Record<string, PDFDocumentProxy>; forms: Record<string, Values>; urls: Record<string, string>; chosen: Set<string>
  onChoose(id: string): void; onOpen(id: string): void; onMove(ids: string[], to: number): void; onTurn(ids: string[]): void; onCopy(id: string): void; onCut(ids: string[]): void
}) {
  const list = useRef<HTMLOListElement>(null), press = useRef<{ id: string; x: number; y: number; on: boolean } | null>(null), dropped = useRef(false)
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number; to: number } | null>(null)
  // the gap nearest the pointer, reading across and then down
  const gap = (x: number, y: number) => {
    const boxes = [...list.current!.children].map((c) => c.getBoundingClientRect())
    let best = 0, bd = Infinity
    boxes.forEach((b, i) => { const d = Math.hypot(x - (b.left + b.width / 2), (y - (b.top + b.height / 2)) * 1.4); if (d < bd) { bd = d; best = x > b.left + b.width / 2 ? i + 1 : i } })
    return best
  }
  const end = (go: boolean) => {
    const d = drag; press.current = null; dropped.current = go; setDrag(null) // letting go is also a click, which must not open the page
    if (go && d) onMove(chosen.has(d.id) ? pages.filter((p) => chosen.has(p.id)).map((p) => p.id) : [d.id], d.to)
  }
  return (
    <ol ref={list} className={styles.grid} data-dragging={drag ? '' : undefined}>
      {pages.map((p, i) => {
        const held = drag && (drag.id === p.id || (chosen.has(drag.id) && chosen.has(p.id)))
        return (
          <li key={p.id} data-held={held ? '' : undefined} data-gap={drag?.to === i ? 'before' : drag?.to === pages.length && i === pages.length - 1 ? 'after' : undefined} data-chosen={chosen.has(p.id) || undefined}>
            <button type="button" className={styles.thumb} style={drag?.id === p.id ? { transform: `translate(${drag.dx}px, ${drag.dy}px) scale(.94)` } : undefined} aria-label={`Page ${i + 1}. Open to edit; arrow keys with Alt move it`}
              onPointerDown={(e) => { dropped.current = false; if (!e.button) press.current = { id: p.id, x: e.clientX, y: e.clientY, on: false } }}
              onPointerMove={(e) => {
                const s = press.current
                if (!s || s.id !== p.id || (!s.on && (e.pointerType === 'touch' || Math.hypot(e.clientX - s.x, e.clientY - s.y) < 6))) return
                if (!s.on) { s.on = true; e.currentTarget.setPointerCapture(e.pointerId) }
                setDrag({ id: p.id, dx: e.clientX - s.x, dy: e.clientY - s.y, to: gap(e.clientX, e.clientY) })
              }}
              onPointerUp={() => { if (press.current?.on) end(true) }} onPointerCancel={() => end(false)}
              onClick={(e) => { press.current = null; if (dropped.current) { dropped.current = false; return } if (e.shiftKey || e.metaKey || e.ctrlKey) onChoose(p.id); else onOpen(p.id) }}
              onKeyDown={(e) => { if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); onMove([p.id], e.key === 'ArrowLeft' ? Math.max(0, i - 1) : i + 2) } else if (e.key === 'Delete') onCut([p.id]) }}>
              <Sheet page={p} pdf={p.doc ? pdfs[p.doc] : null} width={190} />{p.doc && forms[p.doc] && <Filled page={p} pdf={pdfs[p.doc]} values={forms[p.doc]} />}<Marks page={p} urls={urls} />
            </button>
            <div className={styles.under}>
              <label><input type="checkbox" checked={chosen.has(p.id)} onChange={() => onChoose(p.id)} /><span className="sr-only">Pick page </span>{i + 1}</label>
              <span>
                <button type="button" className={styles.nudge} aria-label={`Move page ${i + 1} earlier`} disabled={!i} onClick={() => onMove([p.id], i - 1)}><Icon d="M10 3.5L5.5 8L10 12.5" /></button>
                <button type="button" className={styles.nudge} aria-label={`Move page ${i + 1} later`} disabled={i === pages.length - 1} onClick={() => onMove([p.id], i + 2)}><Icon d="M6 3.5L10.5 8L6 12.5" /></button>
                <button type="button" title="Turn" aria-label={`Turn page ${i + 1}`} onClick={() => onTurn([p.id])}><Icon d={ICON.turn} /></button>
                <button type="button" title="Duplicate" aria-label={`Duplicate page ${i + 1}`} onClick={() => onCopy(p.id)}><Icon d={ICON.copy} /></button>
                <button type="button" title="Delete" aria-label={`Delete page ${i + 1}`} onClick={() => onCut([p.id])}><Icon d={ICON.cut} /></button>
              </span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
