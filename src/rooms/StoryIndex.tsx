import Link from 'next/link'
import type { Story } from '@/content/types'
import styles from './room.module.css'

/** Plain, scannable list under the flow map: the no-frills path to every story. */
export function StoryIndex({ stories }: { stories: Story[] }) {
  return (
    <ol className={styles.list} style={{ listStyle: 'none' }}>
      {stories.map((s) => (
        <li key={s.slug}>
          <Link href={`/${s.kind}/${s.slug}`} className={styles.row}>
            <span className={styles.idx}>{s.index}</span>
            <span><span className={styles.t}>{s.title}</span><span className={styles.s}>{s.org}</span></span>
            <span className={styles.meta}>{s.lede.highlight.replace(/\.$/, '')}</span>
          </Link>
        </li>
      ))}
    </ol>
  )
}
