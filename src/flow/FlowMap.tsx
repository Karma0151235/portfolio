'use client'
import Link from 'next/link'
import { useState } from 'react'
import { layoutFlow, SLOT, type FlowItem } from './layout'
import styles from './flow.module.css'

type Props = {
  items: (FlowItem & { href: string })[]
  categories: string[]
  outcomes: string[]
  heads: [string, string, string]
  height?: number
}

const MARK: Record<string, string> = { live: '● LIVE', playable: '▶ PLAYABLE' }

export function FlowMap({ items, categories, outcomes, heads, height = 330 }: Props) {
  const L = layoutFlow(items, categories, outcomes, { w: 900, h: height })
  const [hot, setHot] = useState<string | null>(null)
  return (
    <div className={styles.wrap}>
      <svg viewBox={`0 -14 ${L.w} ${L.h + 20}`} className={`${styles.svg} ${hot ? styles.dim : ''}`} role="group" aria-label={`${heads[0]} to ${heads[1]} to ${heads[2]}`}>
        <text x={L.xs[0]} y={-2} textAnchor="middle" className={styles.head}>{heads[0]}</text>
        <text x={L.xs[1]} y={-2} textAnchor="middle" className={styles.head}>{heads[1]}</text>
        <text x={L.xs[2]} y={-2} textAnchor="middle" className={`${styles.head} ${styles.redText}`}>{heads[2]}</text>
        {L.edges.map((e, i) => (
          <g key={i} className={hot === e.item ? styles.hot : undefined}>
            <path d={e.d} className={styles.edge} strokeWidth={SLOT - 3} />
            <path d={e.d} className={styles.ink} strokeWidth={1.2} />
          </g>
        ))}
        {L.categories.map((n) => (
          <g key={n.id}>
            <rect x={n.x} y={n.y} width={3} height={n.h} className={styles.bar} />
            <text x={n.x - 10} y={n.y + n.h / 2 + 4} textAnchor="end" className={styles.label}>{n.label.toUpperCase()}</text>
          </g>
        ))}
        {L.outcomes.map((n) => (
          <g key={n.id}>
            <rect x={n.x - 3} y={n.y} width={3} height={n.h} className={styles.barRed} />
            <text x={n.x + 10} y={n.y + n.h / 2 + 4} className={`${styles.label} ${styles.redText}`}>{n.label.toUpperCase()}</text>
          </g>
        ))}
        {L.items.map((n, k) => {
          const it = items[k]
          return (
            <Link key={n.id} href={it.href} className={`${styles.node} ${hot === n.id ? styles.on : ''}`}
              onMouseEnter={() => setHot(n.id)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(n.id)} onBlur={() => setHot(null)}>
              <rect x={n.x - 72} y={n.y} width={144} height={n.h} rx={6} />
              <text x={n.x} y={n.y + n.h / 2 + 4.5} textAnchor="middle">{it.label}</text>
              {it.status && MARK[it.status] && <text x={n.x + 80} y={n.y + n.h / 2 + 3.5} className={styles.mark}>{MARK[it.status]}</text>}
            </Link>
          )
        })}
      </svg>
    </div>
  )
}
