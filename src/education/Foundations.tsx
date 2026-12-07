'use client'
import { useEffect, useRef, useState } from 'react'
import { education } from '@/content'
import type { FigureSpec } from '@/content/types'
import { Figure } from '@/sketch/Figure'
import { SketchStage } from '@/sketch/SketchStage'
import styles from './foundations.module.css'

const SHORT: Record<string, string> = { lancaster: 'Lancaster', stpauls: 'St. Paul\'s', ecole42: '42 Malaysia', um: 'Univ. of Malaya' }

const spec: FigureSpec = {
  builder: 'strata',
  params: { layers: education.map((s) => ({ label: s.id, thickness: s.thickness })) },
  caption: 'Section through the foundations',
  frustum: 18,
  labels: [
    ...education.map((s, i) => ({
      anchor: `layer${i}`, value: SHORT[s.id], caption: s.credential.toUpperCase().slice(0, 34),
      side: (i % 2 ? 'left' : 'right') as 'left' | 'right', dy: [70, 60, -10, -60][i], showAt: 0.12 + i * 0.16, red: s.id === 'stpauls',
    })),
    { anchor: 'piers', value: 'The building', caption: 'RESTS ON ALL FOUR', side: 'right' as const, dy: -40, showAt: 0.7 },
  ],
}

export function Foundations() {
  const track = useRef<HTMLDivElement>(null)
  // the figure is only sticky on wide screens; on phones it scrolls, so it drives its own progress
  const [wide, setWide] = useState(true)
  useEffect(() => {
    if (!window.matchMedia) return
    const m = window.matchMedia('(min-width: 761px)'), on = () => setWide(m.matches)
    on(); m.addEventListener('change', on); return () => m.removeEventListener('change', on)
  }, [])
  return (
    <SketchStage>
      <div ref={track} className={styles.grid}>
        <div className={styles.copy}>
          {education.map((s) => (
            <article key={s.id} className={styles.stratum} aria-label={s.school}>
              <div className="eyebrow">{s.dates}</div>
              <h2 className={`${styles.school} ${s.id === 'stpauls' ? 'red' : ''}`}>{s.school}</h2>
              <p className={styles.cred}>{s.credential}</p>
              <ul className={styles.points}>{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </article>
          ))}
        </div>
        <div className={styles.side}>
          <Figure spec={spec} seed={4242} n={1} track={wide ? track : undefined} className={styles.fig} />
        </div>
      </div>
    </SketchStage>
  )
}
