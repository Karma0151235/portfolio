'use client'
import Link from 'next/link'
import { startTransition, useEffect, useRef, useState, ViewTransition, type ReactNode } from 'react'
import type { Award } from '@/content/types'
import { sound } from '@/ui/sound'
import bay from '@/rooms/bayplan.module.css'
import styles from './treasury.module.css'

const COLS = 3

/**
 * The treasury drawn in plan: one bay per award. A bay expands in place into a panel that covers the plan
 * (shared-name ViewTransition morph), and collapses back on Close or Escape, returning focus to the bay.
 */
type Marks = Record<string, ReactNode[]>

/** Logos arrive pre-rendered from the server (`bayMarks` small, `panelMarks` drawn in), so no path data ships to the browser. */
export function AwardPlan({ awards, bayMarks, panelMarks, photos = {} }: { awards: Award[]; bayMarks: Marks; panelMarks: Marks; photos?: Record<string, ReactNode> }) {
  const [open, setOpen] = useState<string | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const bays = useRef<Record<string, HTMLButtonElement | null>>({})
  const last = useRef<string | null>(null)
  const rows = Math.ceil(awards.length / COLS)
  const current = awards.find((a) => a.slug === open)

  const openRef = useRef<string | null>(open)
  const show = (slug: string | null, i = 0) => {
    sound.note(i, slug ? 'open' : 'back')
    if (slug) last.current = slug
    openRef.current = slug
    startTransition(() => setOpen(slug))
  }

  // Escape works wherever focus is, even mid-morph: effects wait for the animation, so which bay is open is
  // recorded by the handlers that open and close it, not read back from state
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && openRef.current) { openRef.current = null; sound.note(0, 'back'); startTransition(() => setOpen(null)) } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // on phones the award is a fixed sheet, so the page behind it stays put; on wider screens the panel sits
  // in the page, so the page must keep scrolling (otherwise Close can be stranded above the fold)
  useEffect(() => {
    if (!open || !window.matchMedia?.('(max-width: 760px)').matches) return
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [open])

  useEffect(() => {
    if (open) {
      const top = panelRef.current?.getBoundingClientRect().top ?? 0
      if (top < 72) window.scrollBy({ top: top - 72, behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) // bring Close below the sticky top bar
      closeRef.current?.focus({ preventScroll: true })
    }
    else if (last.current) bays.current[last.current]?.focus()
  }, [open])

  return (
    <div className={bay.site} style={{ '--cols': COLS, '--rows': rows } as React.CSSProperties}>
      <div className={bay.walls}>
        <ol className={bay.bays} inert={!!open}>
          {awards.map((a, i) => (
            <li key={a.slug} className={bay.cell}>
              {open === a.slug ? (
                <div className={`${bay.bay} ${styles.ghost}`} aria-hidden="true" />
              ) : (
                <ViewTransition name={`award-${a.slug}`} share="morph" default="none">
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
                </ViewTransition>
              )}
            </li>
          ))}
        </ol>
        <span className={bay.cols} aria-hidden="true">
          {Array.from({ length: (COLS + 1) * (rows + 1) }, (_, i) => (
            <i key={i} style={{ left: `${((i % (COLS + 1)) / COLS) * 100}%`, top: `${(Math.floor(i / (COLS + 1)) / rows) * 100}%` }} />
          ))}
        </span>
        {current && (
          <ViewTransition name={`award-${current.slug}`} share="morph" default="none">
            <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="award-title" className={styles.panel}>
              <div className={styles.pHead}>
                <span className="eyebrow">{current.date}</span>
                <button ref={closeRef} type="button" className={styles.close} onClick={() => show(null)}>Close ✕</button>
              </div>
              <div className={styles.pBody}>
                <div>
                  <h2 id="award-title" className={styles.pTitle}>{current.title}</h2>
                  <p className={styles.pNum}>{current.detail}</p>
                  <p className={styles.blurb}>{current.blurb}</p>
                  {current.story && <Link href={current.story} className={styles.story}>Read the story →</Link>}
                  {photos[current.slug] && (
                    <div className={styles.pLogosSmall}>
                      {panelMarks[current.slug]?.map((m, k) => <span key={k} className={styles.pLogoSmall}>{m}</span>)}
                    </div>
                  )}
                </div>
                {photos[current.slug] ? (
                  <figure className={styles.photo}>{photos[current.slug]}</figure>
                ) : (
                  <div className={styles.pLogos}>
                    {panelMarks[current.slug]?.map((m, k) => <span key={k} className={styles.pLogo}>{m}</span>)}
                  </div>
                )}
              </div>
            </div>
          </ViewTransition>
        )}
      </div>
    </div>
  )
}
