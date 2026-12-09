import type { Ref } from 'react'
import type { Visit } from '@/visits/visits'
import { formatVisit, routeLine } from './figures'
import styles from './visitor.module.css'

/**
 * A callout over a figure on the plan, in the verger's card style, with a leader line down to its head:
 * when this visitor came, and the rooms they walked. Positioned by the model each frame through `ref`.
 */
export function VisitorLabel({ visit, now, ref }: { visit: Visit | null; now: number; ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className={styles.callout} aria-hidden={!visit}>
      {visit && (
        <div className={styles.card} key={visit.t}>
          <div className={styles.eyebrow}>Visitor</div>
          <div className={styles.when}>{formatVisit(visit.t, now)}</div>
          <div className={styles.route}>{routeLine(visit.rooms)}</div>
        </div>
      )}
    </div>
  )
}
