'use client'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Drawn, turnOf } from './Marks'
import { fieldsOf, linesOf, type Field, type Line } from './open'
import { Sheet } from './Sheet'
import { fitted, grown } from './text'
import { BASE, CSS_FACE, LINE, newId, sizeOf, turned, type Face, type Mark, type Page, type Text, type Values } from './types'
import styles from './almonry.module.css'

export type Tool = 'move' | 'change' | 'text' | 'draw' | 'highlight' | 'cover'
export type Style = { size: number; face: Face; bold: boolean; color: string }
type Change = (marks: Mark[], o?: { /** part of the same step as the last change */ same?: boolean }) => void

/** one page, large, with everything on it ready to be changed */
export function Editor({ page, pdf, urls, tool, onTool, style, zoom, picked, onPick, onChange, values, onValue }: {
  page: Page; pdf: PDFDocumentProxy | null; urls: Record<string, string>; tool: Tool; onTool(t: Tool): void; style: Style; zoom: number
  picked: string | null; onPick(id: string | null): void; onChange: Change; values: Values; onValue(name: string, v: string | boolean): void
}) {
  const wrap = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLTextAreaElement>(null)
  const [room, setRoom] = useState(0), [W, H] = sizeOf(page), turn = turned(page.base, page.turn), n = page.n
  const [writing, setWriting] = useState<string | null>(null), [live, setLive] = useState<number[] | null>(null), [area, setArea] = useState<[number, number, number, number] | null>(null)
  const [read, setRead] = useState<{ key: string; lines: Line[]; fields: Field[] } | null>(null)
  const act = useRef<{ kind: 'move' | 'size' | 'line' | 'area'; id?: string; from: [number, number]; mark?: Mark; moved: boolean } | null>(null)
  const key = `${page.doc}:${n}:${turn}`, now = read?.key === key ? read : null
  const width = Math.round(Math.max(200, Math.min(room, 860)) * zoom), k = width / W, text = page.marks.find((m) => m.id === writing && m.kind === 'text') as Text | undefined

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setRoom(e.contentRect.width)); ro.observe(wrap.current!)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    if (!pdf) return
    let on = true
    void Promise.all([linesOf(pdf, n, turn).catch(() => []), fieldsOf(pdf, n, turn).catch(() => [])]).then(([lines, fields]) => { if (on) setRead({ key, lines, fields }) })
    return () => { on = false }
  }, [pdf, n, turn, key])
  useLayoutEffect(() => { const b = box.current; if (writing && b && document.activeElement !== b) { b.focus({ preventScroll: true }); b.setSelectionRange(b.value.length, b.value.length) } }, [writing])

  const at = (e: { clientX: number; clientY: number }): [number, number] => { const b = sheet.current!.getBoundingClientRect(); return [(e.clientX - b.left) / k, (e.clientY - b.top) / k] }
  const swap = (id: string, m: Mark, same = false) => onChange(page.marks.map((x) => (x.id === id ? m : x)), { same })
  const done = () => {
    if (!text) { setWriting(null); return }
    setWriting(null)
    if (!text.text.trim()) onChange(page.marks.filter((m) => m.id !== text.id), { same: true })
  }

  /** the paper and the ink where a line of text is, read off the page as drawn */
  const colours = (l: Line): [string, string] => {
    const c = canvas.current, g = c?.getContext('2d', { willReadFrequently: true })
    if (!c || !g) return ['#ffffff', '#000000']
    const s = c.width / W, x = Math.max(0, Math.floor((l.x - 1) * s)), y = Math.max(0, Math.floor((l.y - l.size * 0.85) * s))
    const { data } = g.getImageData(x, y, Math.max(1, Math.min(c.width - x, Math.ceil((l.w + 2) * s))), Math.max(1, Math.min(c.height - y, Math.ceil(l.size * 1.1 * s))))
    const count = new Map<number, number>()
    for (let i = 0; i < data.length; i += 4) { const v = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]; count.set(v, (count.get(v) ?? 0) + 1) }
    const paper = [...count].reduce((a, b) => (b[1] > a[1] ? b : a))[0], off = (v: number) => Math.abs((v >> 16) - (paper >> 16)) + Math.abs(((v >> 8) & 255) - ((paper >> 8) & 255)) + Math.abs((v & 255) - (paper & 255))
    const ink = [...count.keys()].reduce((a, b) => (off(b) > off(a) ? b : a), paper), hex = (v: number) => `#${v.toString(16).padStart(6, '0')}`
    return [hex(paper), off(ink) < 60 ? '#000000' : hex(ink)]
  }
  // the old line is covered in the paper's own colour, and the same words are set over it, ready to change
  const change = (l: Line) => {
    const [paper, ink] = colours(l), up = l.size * 0.86, id = newId()
    const cover: Mark = { id: newId(), kind: 'box', x: l.x - 1, y: l.y - up, w: l.w + 2, h: l.size * 1.12, rot: 0, fill: paper, alpha: 1 }
    const t = fitted({ id, kind: 'text', x: l.x, y: l.y - BASE[l.face] * l.size, w: 1, h: 1, rot: 0, text: l.text, size: l.size, face: l.face, bold: l.bold, color: ink })
    onChange([...page.marks, cover, t]); onPick(id); setWriting(id); onTool('move')
  }

  const down = (e: React.PointerEvent) => {
    if (e.button || (e.target as Element).closest('textarea, input, select, [data-line]')) return
    if (writing) { e.preventDefault(); done(); return }
    const p = at(e), hit = (e.target as Element).closest('[data-mark]')?.getAttribute('data-mark'), size = (e.target as Element).closest('[data-size]')
    if (tool === 'text') {
      e.preventDefault()
      const id = newId(); onChange([...page.marks, fitted({ id, kind: 'text', x: p[0], y: p[1] - style.size * 0.6, w: 1, h: 1, rot: 0, text: '', ...style })])
      onPick(id); setWriting(id); onTool('move'); return
    }
    if (tool === 'draw') { act.current = { kind: 'line', from: p, moved: false }; setLive([...p]) }
    else if (tool === 'highlight' || tool === 'cover') { act.current = { kind: 'area', from: p, moved: false }; setArea([...p, 0, 0]) }
    else if (size && picked) act.current = { kind: 'size', id: picked, from: p, mark: page.marks.find((m) => m.id === picked), moved: false }
    else if (hit) { onPick(hit); act.current = { kind: 'move', id: hit, from: p, mark: page.marks.find((m) => m.id === hit), moved: false } }
    else { onPick(null); return }
    sheet.current!.setPointerCapture(e.pointerId)
  }
  const move = (e: React.PointerEvent) => {
    const a = act.current
    if (!a) return
    const p = at(e), dx = p[0] - a.from[0], dy = p[1] - a.from[1]
    if (a.kind === 'line') { setLive((l) => (l ? [...l, ...p] : l)); return }
    if (a.kind === 'area') { setArea([Math.min(p[0], a.from[0]), Math.min(p[1], a.from[1]), Math.abs(dx), Math.abs(dy)]); return }
    const m = a.mark
    if (!m || (!a.moved && Math.hypot(dx, dy) * k < 3)) return
    if (a.kind === 'move') swap(m.id, { ...m, x: Math.max(-m.w * 0.8, Math.min(W - m.w * 0.2, m.x + dx)), y: Math.max(-m.h * 0.8, Math.min(H - m.h * 0.2, m.y + dy)) }, a.moved)
    else {
      const r = (-m.rot * Math.PI) / 180, lx = dx * Math.cos(r) - dy * Math.sin(r), ly = dx * Math.sin(r) + dy * Math.cos(r)
      if (m.kind === 'box') swap(m.id, grown(m, Math.max(4, m.w + lx), Math.max(4, m.h + ly)), a.moved)
      else {
        const s = Math.max(0.1, (m.w + lx) / m.w, (m.h + ly) / m.h)
        if (m.kind === 'text') { const size = Math.max(4, Math.min(200, Math.round(m.size * s * 2) / 2)); swap(m.id, fitted({ ...m, size }), a.moved) }
        else swap(m.id, { ...grown(m, m.w * s, m.h * s), ...(m.kind === 'ink' && { width: Math.max(0.5, m.width * s) }) }, a.moved)
      }
    }
    a.moved = true
  }
  const up = () => {
    const a = act.current; act.current = null
    if (a?.kind === 'line' && live) {
      const xs = live.filter((_, i) => !(i % 2)), ys = live.filter((_, i) => i % 2), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(1, Math.max(...xs) - x), h = Math.max(1, Math.max(...ys) - y)
      onChange([...page.marks, { id: newId(), kind: 'ink', x, y, w, h, rot: 0, width: Math.max(1, style.size / 8), color: style.color, lines: [live.map((v, i) => (i % 2 ? (v - y) / h : (v - x) / w))] }])
    }
    if (a?.kind === 'area' && area && area[2] > 3 && area[3] > 3) {
      const id = newId(), [x, y, w, h] = area
      onChange([...page.marks, { id, kind: 'box', x, y, w, h, rot: 0, ...(tool === 'highlight' ? { fill: '#ffd84a', alpha: 0.42 } : { fill: '#ffffff', alpha: 1 }) }])
      if (tool === 'cover') onPick(id)
    }
    setLive(null); setArea(null)
  }

  const sel = page.marks.find((m) => m.id === picked), still = tool === 'move' && !writing
  const said = (f: Field) => values[f.name] ?? f.value
  return (
    <div ref={wrap} className={styles.wrap}>
      {room > 0 && (
        <div ref={sheet} className={styles.page} data-page="" data-tool={tool} style={{ width }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { act.current = null; setLive(null); setArea(null) }}
          onDoubleClick={(e) => { const id = (e.target as Element).closest('[data-mark]')?.getAttribute('data-mark'); if (id && page.marks.find((m) => m.id === id)?.kind === 'text') { onPick(id); setWriting(id) } }}>
          <Sheet page={page} pdf={pdf} width={width} ref={canvas} />
          <div className={styles.fields} inert={!still}>
            {now?.fields.map((f, i) => {
              const css = { left: f.x * k, top: f.y * k, width: f.w * k, height: f.h * k, fontSize: Math.min(f.h * 0.68, 11) * k }, label = f.name, v = said(f)
              if (f.kind === 'lines') return <textarea key={i} style={css} aria-label={label} maxLength={f.max} value={String(v)} onChange={(e) => onValue(f.name, e.target.value)} />
              if (f.kind === 'text') return <input key={i} style={css} aria-label={label} maxLength={f.max} value={String(v)} onChange={(e) => onValue(f.name, e.target.value)} />
              if (f.kind === 'choice') return <select key={i} style={css} aria-label={label} value={String(v)} onChange={(e) => onValue(f.name, e.target.value)}><option value="" />{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
              return <input key={i} type={f.kind === 'check' ? 'checkbox' : 'radio'} name={f.name} style={css} aria-label={label} checked={f.kind === 'check' ? !!v : v === f.on} onChange={(e) => onValue(f.name, f.kind === 'check' ? e.target.checked : f.on!)} />
            })}
          </div>
          <svg className={styles.over} viewBox={`0 0 ${W} ${H}`}>
            {page.marks.map((m) => m.id !== writing && (
              <g key={m.id} transform={turnOf(m)} data-mark={still ? m.id : undefined}>
                <Drawn m={m} urls={urls} />
                <rect data-hit="" x={-3} y={-3} width={m.w + 6} height={m.h + 6} />
              </g>
            ))}
            {live && <polyline points={live.join(' ')} fill="none" stroke={style.color} strokeWidth={Math.max(1, style.size / 8)} strokeLinecap="round" strokeLinejoin="round" />}
            {area && <rect x={area[0]} y={area[1]} width={area[2]} height={area[3]} fill={tool === 'highlight' ? '#ffd84a' : '#ffffff'} fillOpacity={tool === 'highlight' ? 0.42 : 0.9} stroke="var(--ink)" strokeWidth={0.5 / k} />}
            {sel && still && (
              <g transform={turnOf(sel)} className={styles.sel}>
                <rect x={-3} y={-3} width={sel.w + 6} height={sel.h + 6} strokeWidth={1.4 / k} />
                <circle data-size="" cx={sel.w + 3} cy={sel.h + 3} r={7 / k} strokeWidth={1.4 / k} />
              </g>
            )}
          </svg>
          {tool === 'change' && now?.lines.map((l, i) => (
            <button key={i} type="button" data-line="" className={styles.line} aria-label={`Change: ${l.text}`} style={{ left: (l.x - 2) * k, top: (l.y - l.size * 0.9) * k, width: (l.w + 4) * k, height: l.size * 1.2 * k }} onClick={() => change(l)} />
          ))}
          {tool === 'change' && now && !now.lines.length && <p className={styles.none}>There’s no text here to change. If it’s a scan, use Cover and then Text.</p>}
          {text && (
            <textarea ref={box} className={styles.write} aria-label="Text on the page" value={text.text} spellCheck={false} wrap="off" onBlur={done}
              onChange={(e) => swap(text.id, fitted({ ...text, text: e.target.value }), true)}
              onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); done() } }}
              style={{ left: (text.x + text.w / 2) * k, top: (text.y + text.h / 2) * k, width: (text.w + text.size) * k, height: text.h * k, marginLeft: (-text.w / 2) * k, marginTop: (-text.h / 2) * k, transformOrigin: `${(text.w / 2) * k}px 50%`, transform: `rotate(${text.rot}deg)`, font: `${text.bold ? 700 : 400} ${text.size * k}px/${LINE} ${CSS_FACE[text.face]}`, color: text.color }} />
          )}
        </div>
      )}
    </div>
  )
}
