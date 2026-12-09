'use client'
import { useEffect, useState } from 'react'
import type { Entry } from './book'
import styles from './book.module.css'

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kuala_Lumpur' })

/** the visitors' book: notes left at the bell that their writers asked to sign in, and Stephen approved */
export function VisitorsBook() {
  const [entries, setEntries] = useState<Entry[] | null>(null)
  useEffect(() => {
    let live = true
    fetch('/api/book').then((r) => (r.ok ? r.json() : [])).then((e: unknown) => { if (live) setEntries(Array.isArray(e) ? (e as Entry[]) : []) }).catch(() => { if (live) setEntries([]) })
    return () => { live = false }
  }, [])
  return (
    <section className={styles.book} aria-labelledby="visitors-book">
      <div className="eyebrow" id="visitors-book">The visitors&apos; book</div>
      {entries && entries.length > 0 && (
        <ol className={styles.entries}>
          {entries.map((e, i) => (
            <li key={i} className={styles.entry}><time dateTime={new Date(e.t).toISOString()}>{DAY.format(e.t)}</time><p>{e.text}</p></li>
          ))}
        </ol>
      )}
      {entries && entries.length === 0 && (
        <p className={styles.empty}>No one has signed it yet. Ring the bell at the west door of the plan, leave a note and tick &ldquo;sign the visitors&apos; book&rdquo;.</p>
      )}
    </section>
  )
}
