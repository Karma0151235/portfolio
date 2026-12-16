'use client'
import Link from 'next/link'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Award } from '@/content/types'
import { grow } from '@/pop/pop'
import { sound } from '@/ui/sound'
import bay from '@/rooms/bayplan.module.css'
import tt from '@/rooms/turntable.module.css'
import styles from './treasury.module.css'

const COLS = 3
type Marks = Record<string, ReactNode[]>
type Chip = { name: string; ids: number[] | null; sep?: boolean; count?: number }

const chipsFor = (awards: Award[]): Chip[] => {
  const of = (f: (a: Award) => boolean) => awards.flatMap((a, i) => (f(a) ? [i] : []))
  const kinds = [['Hackathons', 'Hackathon'], ['Case competitions', 'Case competition'], ['Selective programmes', 'Selective programme']] as const
  return [
    { name: 'All', ids: null },
    ...kinds.map(([name, k], n) => ({ name, ids: of((a) => a.kind === k), sep: n === kinds.length - 1 })),
    ...(['Podium', 'Top 10%'] as const).map((p) => { const ids = of((a) => a.place === p); return { name: p, ids, count: ids.length } }),
  ]
}

/**
 * The treasury drawn in plan: one bay per award, its logos on the floor, and a lamp that follows the cursor across
 * it. The chips light the bays they hold and dim the rest. A bay opens a small framed card that grows out of the bay
 * itself and shrinks back into it on Close or Escape, returning focus to the bay.
 * Logos arrive pre-rendered from the server (`bayMarks` small, `panelMarks` drawn in), so no path data ships here.
 */
export function AwardPlan({ awards, bayMarks, panelMarks, photos = {} }: { awards: Award[]; bayMarks: Marks; panelMarks: Marks; photos?: Record<string, ReactNode> }) {
  const [open, setOpen] = useState<string | null>(null)
  // closing: the card is shrinking back into its bay, and the plan is already free to use
  const [closing, setClosing] = useState(false)
  const [chip, setChip] = useState(0)
  const chips = chipsFor(awards)
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const bays = useRef<Record<string, HTMLButtonElement | null>>({})
  const last = useRef<string | null>(null)
  const openRef = useRef<string | null>(null)
  const rows = Math.ceil(awards.length / COLS)
  const current = awards.find((a) => a.slug === open)

  const show = (slug: string, i: number) => { sound.note(i, 'open'); last.current = openRef.current = slug; setClosing(false); setOpen(slug) }
  // the card shrinks back into its bay, then goes (at once where nothing animates)
  const hide = () => {
    const slug = openRef.current, el = panelRef.current, from = slug ? bays.current[slug] : null
    if (!slug) return
    openRef.current = null; sound.note(0, 'back')
    if (!el || !from || typeof el.animate !== 'function') { setOpen(null); return }
    setClosing(true); from.focus({ preventScroll: true })
    void grow(el, from, { reverse: true, ms: 420 }).then(() => {
      if (openRef.current === null) { setOpen(null); setClosing(false) }
    })
  }
  const hideRef = useRef(hide); useLayoutEffect(() => { hideRef.current = hide })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && openRef.current) hideRef.current() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // on phones the card is a fixed sheet, so the page behind it stays put
  useEffect(() => {
    if (!open || !window.matchMedia?.('(max-width: 760px)').matches) return
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [open])

  // the card grows out of the bay that was pressed
  useLayoutEffect(() => {
    const el = panelRef.current, from = open ? bays.current[open] : null
    if (open && el && from) void grow(el, from, { ms: 460 })
  }, [open])

  useEffect(() => {
    if (open) closeRef.current?.focus({ preventScroll: true })
    else if (last.current && !bays.current[last.current]?.contains(document.activeElement)) bays.current[last.current]?.focus({ preventScroll: true })
  }, [open])

  // the lamp: a pool of light that follows the cursor over the plan
  const site = useRef<HTMLDivElement>(null)
  const onMove = (e: React.PointerEvent) => {
    const el = site.current; if (!el || e.pointerType !== 'mouse') return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`); el.dataset.lit = ''
  }

  const bar = useRef<HTMLDivElement>(null)
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null)
  useLayoutEffect(() => {
    const measure = () => { const b = bar.current?.querySelectorAll<HTMLButtonElement>('button')[chip]; if (b) setPill({ x: b.offsetLeft, w: b.offsetWidth }) }
    measure(); window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [chip])
  const members = chips[chip].ids

  return (
    <>
      <div className={`${tt.chips} ${styles.chips}`} role="toolbar" aria-label="Sort the treasury" ref={bar}>
        {pill && <span className={tt.pill} style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} aria-hidden="true" />}
        {chips.map((c, k) => (
          <button key={c.name} type="button" className={tt.chip} aria-pressed={k === chip} onClick={() => setChip(k === chip && k ? 0 : k)}>
            {c.name}
            {c.count !== undefined && <span className={tt.count}>{c.count}</span>}
            {c.sep && <span className={tt.sep} aria-hidden="true" />}
          </button>
        ))}
      </div>
      <div ref={site} className={`${bay.site} ${styles.site}`} style={{ '--cols': COLS, '--rows': rows } as React.CSSProperties}
        onPointerMove={onMove} onPointerLeave={() => { if (site.current) delete site.current.dataset.lit }}>
        <div className={bay.walls}>
          <ol className={bay.bays} inert={!!open && !closing}>
            {awards.map((a, i) => (
              <li key={a.slug} className={bay.cell} data-dim={members && !members.includes(i) ? '' : undefined}>
                <button ref={(el) => { bays.current[a.slug] = el }} type="button" className={`${bay.bay} ${styles.btn}`}
                  aria-label={`${a.title}: details`} aria-haspopup="dialog" onClick={() => show(a.slug, i)}>
                  <span className={bay.label}>{a.date.toUpperCase()}</span>
                  <span className={bay.num}>{a.rank}</span>
                  <span className={`${bay.art} ${styles.art}`}>
                    {bayMarks[a.slug]?.map((m, k) => <span key={k} className={styles.logo}>{m}</span>)}
                  </span>
                  <span className={bay.tb}>
                    <span className={bay.tt}><b>{a.title}</b><span>{a.detail}</span></span>
                    <span className={bay.sheet}>SHEET<b>T-{String(i + 1).padStart(2, '0')}</b></span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <span className={bay.cols} aria-hidden="true">
            {Array.from({ length: (COLS + 1) * (rows + 1) }, (_, i) => (
              <i key={i} style={{ left: `${((i % (COLS + 1)) / COLS) * 100}%`, top: `${(Math.floor(i / (COLS + 1)) / rows) * 100}%` }} />
            ))}
          </span>
          {current && (
            <>
              <div className={styles.veil} aria-hidden="true" onClick={hide} data-closing={closing ? '' : undefined} />
              <div ref={panelRef} key={current.slug} role="dialog" data-closing={closing ? '' : undefined} aria-modal="true" aria-labelledby="award-title" className={styles.panel}>
                {photos[current.slug] && <figure className={styles.photo}>{photos[current.slug]}</figure>}
                <div className={styles.pText}>
                  <div className={styles.pHead}>
                    <span className="eyebrow">{current.date} · {current.kind}</span>
                    <button ref={closeRef} type="button" className={styles.close} onClick={hide}>Close ✕</button>
                  </div>
                  <h2 id="award-title" className={styles.pTitle}>{current.title}</h2>
                  <p className={styles.pNum}>{current.detail}</p>
                  <p className={styles.blurb}>{current.blurb}</p>
                  <div className={styles.pFoot}>
                    <div className={styles.pLogosSmall}>
                      {panelMarks[current.slug]?.map((m, k) => <span key={k} className={styles.pLogoSmall}>{m}</span>)}
                    </div>
                    {current.story && <Link href={current.story} className={styles.story} data-pop>Read the story →</Link>}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}
