'use client'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { sound } from '@/ui/sound'
import treasury from '@/treasury/treasury.module.css'
import { Chips } from './Chips'
import { day, LOG } from './log'
import { Panel } from './Panel'
import { SessionSheet } from './SessionSheet'
import type { Main, Session, Sessions } from './types'
import styles from './lifting.module.css'

const LENSES = ['t', 's', 'b', 'd'] as const
type Lens = (typeof LENSES)[number]
type Stone = { x: number; y: number; w: number; h: number; row: number }
export const LIFT_OF: Record<Main, string> = { s: 'squat', b: 'bench', d: 'deadlift' }

/** the courses, oldest first: eighteen sessions to a row until the training blocks begin, then a block to a row */
export function courses(ses: Session[]): number[][] {
  const rows: number[][] = [], early = ses.flatMap((s, i) => (s.m === null ? [i] : []))
  for (let i = 0; i < early.length; i += 18) rows.push(early.slice(i, i + 18))
  let m: number | null = null
  ses.forEach((s, i) => { if (s.m === null) return; if (s.m !== m) { rows.push([]); m = s.m } rows.at(-1)!.push(i) })
  return rows
}
const size = (phone: boolean) => ({ W: phone ? 500 : 1000, h: phone ? 19 : 17 })
function lay(ses: Session[], phone: boolean): Stone[] {
  const { W, h } = size(phone), rows = courses(ses), sum = (r: number[]) => r.reduce((n, i) => n + ses[i].n, 0), most = Math.max(...rows.map(sum)), out: Stone[] = []
  rows.forEach((r, row) => {
    let x = (W - (W * sum(r)) / most) / 2
    for (const i of r) { const w = (W * ses[i].n) / most; out[i] = { x: x + 0.8, y: 4.8 + (rows.length - 1 - row) * h, w: Math.max(1.5, w - 1.6), h: h - 1.6, row }; x += w }
  })
  return out
}

const PHONE = '(max-width: 640px)'
const usePhone = () => useSyncExternalStore(
  (f) => { const m = window.matchMedia?.(PHONE); m?.addEventListener('change', f); return () => m?.removeEventListener('change', f) },
  () => !!window.matchMedia?.(PHONE).matches, () => false)

/** every stone; it only redraws when the lens changes, never as the pointer moves */
const Stones = memo(function Stones({ ses, stones, lens }: { ses: Session[]; stones: Stone[]; lens: Lens }) {
  const top = Math.max(...ses.map((s) => s[lens]))
  return ses.map((s, i) => {
    const q = stones[i], record = s.pr.some((p) => lens === 't' || p[0] === lens)
    // everything: a little variation, as cut stone has; one lift: the more of it that day, the darker
    const tone = record ? 0.9 : lens === 't' ? 0.1 + 0.16 * ((s.t * 7919) % 1) : s[lens] ? 0.12 + (0.7 * s[lens]) / top : 0.02
    return <rect key={i} data-i={i} data-record={record ? '' : undefined} x={q.x.toFixed(1)} y={q.y} width={q.w.toFixed(1)} height={q.h} rx={1.5} style={{ fillOpacity: +tone.toFixed(2), '--d': `${(q.row * 0.014).toFixed(2)}s` } as React.CSSProperties} />
  })
})

/** Every session as a stone. Pointing at one draws it out of the wall; pressing it opens that day's log. */
export function Wall() {
  const [data, setData] = useState<Sessions | null>(null), [failed, setFailed] = useState(false)
  const [lens, setLens] = useState(0), [at, setAt] = useState<number | null>(null), [open, setOpen] = useState(false)
  const host = useRef<HTMLDivElement>(null), tip = useRef<HTMLDivElement>(null)
  const phone = usePhone(), { W, h } = size(phone), H = LOG.rows * h + 8

  // a quarter of a megabyte before compression, so only once the wall is nearly in view
  useEffect(() => {
    let gone = false
    const load = () => fetch('/lifting/sessions.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((d: Sessions) => { if (!gone) setData(d) }).catch(() => { if (!gone) setFailed(true) })
    if (typeof IntersectionObserver === 'undefined') { void load(); return () => { gone = true } }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); void load() } }, { rootMargin: '500px' })
    io.observe(host.current!)
    return () => { gone = true; io.disconnect() }
  }, [])

  const stones = useMemo(() => (data ? lay(data.ses, phone) : []), [data, phone])
  const s = data && at !== null ? data.ses[at] : null, q = at !== null ? stones[at] : null

  useLayoutEffect(() => {
    const el = tip.current, box = host.current; if (!el || !box || !q) return
    const k = box.clientWidth / W
    el.style.transform = `translate(${Math.max(0, Math.min(box.clientWidth - el.offsetWidth, (q.x + q.w / 2) * k - el.offsetWidth / 2))}px, ${q.y * k - el.offsetHeight - 14}px)`
  })

  const over = (e: React.SyntheticEvent) => { const i = (e.target as SVGElement).dataset?.i; return i === undefined ? null : +i }
  const show = (i: number) => { sound.note(i, 'open'); setAt(i); setOpen(true) }
  const step = (d: number) => setAt((i) => Math.max(0, Math.min(LOG.sessions - 1, (i ?? 0) + d)))
  const onKey = (e: React.KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 16, ArrowDown: -16 }[e.key]
    if (d) { e.preventDefault(); if (at === null) setAt(LOG.sessions - 1); else step(d) }
    else if ((e.key === 'Enter' || e.key === ' ') && at !== null) { e.preventDefault(); show(at) }
  }

  return (
    <>
      <Chips names={['Everything', 'Squat', 'Bench', 'Deadlift']} at={lens} onPick={(i) => { setAt(null); setLens(i) }} label="Show on the wall" />
      <div ref={host} className={styles.wall} style={{ aspectRatio: `${W} / ${H}` }} tabIndex={0} role="application"
        aria-label={`A wall of ${LOG.sessions} stones, one for each session. Arrow keys move between them, Enter opens one.`}
        onPointerOver={(e) => { if (e.pointerType === 'mouse') { const i = over(e); if (i !== null) setAt(i) } }} onPointerLeave={() => { if (!open) setAt(null) }}
        onBlur={() => { if (!open) setAt(null) }} onKeyDown={onKey} onClick={(e) => { const i = over(e); if (i !== null) show(i) }}>
        {failed && <p className={styles.key}>The log didn’t load. Refreshing the page usually brings it back.</p>}
        {data && (
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            <g className={styles.lay}><Stones ses={data.ses} stones={stones} lens={LENSES[lens]} /></g>
            {q && s && (
              <>
                <rect className={styles.socket} x={q.x} y={q.y} width={q.w} height={q.h} rx={1.5} />
                <rect key={at} className={styles.held} data-held="" data-record={s.pr.length ? '' : undefined} x={q.x} y={q.y} width={q.w} height={q.h} rx={1.5} />
              </>
            )}
          </svg>
        )}
        <div ref={tip} className={styles.tip} role="status" data-on={s ? '' : undefined}>
          {s && <><b>{day(s.day, 'short')}</b>{s.c && ` · ${s.c}`}<br />{s.n} working sets{s.pr.length > 0 && <> · <b className="red">{s.pr.map((p) => `${LIFT_OF[p[0]]} ${p[1]}`).join(', ')}</b></>}</>}
        </div>
      </div>
      {open && data && s && at !== null && (
        <Panel from={() => host.current?.querySelector('[data-held]') ?? null} onClose={() => { setOpen(false); host.current?.focus({ preventScroll: true }) }} title={day(s.day)}
          eyebrow={`${s.c ?? 'Before the blocks'} · stone ${at + 1} of ${LOG.sessions}`}
          actions={<>
            <button type="button" className={treasury.close} aria-label="Earlier session" disabled={at === 0} onClick={() => step(-1)}>←</button>
            <button type="button" className={treasury.close} aria-label="Later session" disabled={at === LOG.sessions - 1} onClick={() => step(1)}>→</button>
          </>}>
          <SessionSheet key={at} session={s} data={data} />
        </Panel>
      )}
    </>
  )
}
