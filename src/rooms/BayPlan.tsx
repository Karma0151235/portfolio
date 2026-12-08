import { NoteLink } from '@/ui/NoteLink'
import { ViewTransition } from 'react'
import type { Story } from '@/content/types'
import type { LogoId } from '@/logos'
import { Logo } from '@/ui/Logo'
import styles from './bayplan.module.css'

export type BayItem = {
  id: string; href: string; title: string; org: string; dates: string
  /** e.g. "FINANCE → AWARD-WINNING" */
  label: string
  num: string; cap: string; sheet: string
  logo?: LogoId[]; status?: string; term?: string
}

const fmt = (s: Story) => { const o = s.outcomes[0]; return `${o.prefix ?? ''}${o.value}${o.suffix ?? ''}` }

export function bayItems(stories: Story[], series: string): BayItem[] {
  return stories.map((s, i) => ({
    id: s.slug, href: `/${s.kind}/${s.slug}`, title: s.title, org: s.org.split(' · ')[0],
    dates: s.dates ?? s.event?.split(' · ').pop() ?? '',
    label: `${s.flow.category} → ${s.flow.outcome}`.toUpperCase(),
    num: fmt(s), cap: s.outcomes[0].caption, sheet: `${series}-${String(i + 1).padStart(2, '0')}`,
    logo: s.logo, status: s.status, term: s.term,
  }))
}

const MARK: Record<string, string> = { live: '● LIVE', playable: '▶ PLAYABLE' }

/**
 * The room drawn in plan, divided into bays between columns. Each bay is a drawing sheet:
 * logo, headline number, title block. It morphs into the story header on click (shared ViewTransition name).
 */
export function BayPlan({ items, columns, years }: { items: BayItem[]; columns: number; years?: string[] }) {
  const rows = Math.ceil(items.length / columns)
  return (
    <div className={styles.site} style={{ '--cols': columns, '--rows': rows } as React.CSSProperties}>
      <div className={styles.walls}>
        <ol className={styles.bays}>
          {items.map((b, i) => (
            <li key={b.id} className={styles.cell}>
              <ViewTransition name={`bay-${b.id}`} share="morph" default="none">
                <NoteLink href={b.href} note={i} className={styles.bay}>
                  <span className={styles.label}>{b.label}{b.status && MARK[b.status] && <span className={styles.mark}>{MARK[b.status]}</span>}</span>
                  <span className={styles.num}>{b.num}<small>{b.cap}</small></span>
                  <span className={styles.art}>
                    {b.logo?.length
                      ? b.logo.map((l) => <span key={l} className={styles.logo}><Logo id={l} /></span>)
                      : <span className={styles.mono} aria-hidden="true">{b.title.slice(0, 1)}</span>}
                  </span>
                  <span className={styles.tb}>
                    <span className={styles.tt}><b>{b.title}{b.term && <span className="tag">{b.term}</span>}</b><span>{b.org} · {b.dates}</span></span>
                    <span className={styles.sheet}>SHEET<b>{b.sheet}</b></span>
                  </span>
                </NoteLink>
              </ViewTransition>
            </li>
          ))}
        </ol>
        {/* columns at every bay corner */}
        <span className={styles.cols} aria-hidden="true">
          {Array.from({ length: (columns + 1) * (rows + 1) }, (_, i) => (
            <i key={i} style={{ left: `${((i % (columns + 1)) / columns) * 100}%`, top: `${(Math.floor(i / (columns + 1)) / rows) * 100}%` }} />
          ))}
        </span>
      </div>
      {years && (
        <div className={styles.dim} aria-hidden="true">
          {years.map((y, i) => <span key={i}>{y}</span>)}
        </div>
      )}
    </div>
  )
}
