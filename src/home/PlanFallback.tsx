import Link from 'next/link'
import { planBox, ROOMS, roomBBox } from './plan'
import styles from './home.module.css'

/** The same plan as a flat drawing with real links: no WebGL needed. */
export function PlanFallback() {
  return (
    <svg className={styles.fallback} viewBox={planBox(3)} role="group" aria-label="Floor plan">
      {ROOMS.map((r) => {
        const [x, y, w, h] = roomBBox(r)
        return (
          <Link key={r.id} href={r.href} className={`${styles.fbRoom} ${r.hidden ? styles.fbHidden : ''}`} data-main={r.aside || r.hidden ? undefined : ''} aria-label={r.label}>
            {r.oct ? <circle cx={r.oct[0]} cy={r.oct[1]} r={r.oct[2]} />
              : r.apse ? <path d={`M${x},${y} h${r.rect![2]} a${h / 2},${h / 2} 0 0 1 0,${h} h${-r.rect![2]} z`} />
              : <rect x={x} y={y} width={w} height={h} />}
            <text x={x + w / 2} y={y + h / 2 + 1}>{r.hidden ? '∗' : r.label.toUpperCase()}</text>
          </Link>
        )
      })}
    </svg>
  )
}
