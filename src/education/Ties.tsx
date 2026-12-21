import type { Stratum } from '@/content/types'
import styles from './education.module.css'

/** a school's ties (who it answers to) and its own site, under its points */
export function Ties({ e }: { e: Stratum }) {
  if (!e.note && !e.site) return null
  return (
    <p className={styles.ties}>
      {e.note}{e.note && e.site && ' '}
      {e.site && <a href={e.site} target="_blank" rel="noopener noreferrer">{new URL(e.site).hostname.replace(/^www\./, '')} <span aria-hidden="true">↗</span></a>}
    </p>
  )
}
