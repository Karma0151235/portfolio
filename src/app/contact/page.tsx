import type { Metadata } from 'next'
import Link from 'next/link'
import { recognition, site } from '@/content'
import { RoomHeader } from '@/rooms/RoomHeader'
import { CopyEmail } from '@/ui/CopyEmail'
import { TopBar } from '@/ui/TopBar'
import room from '@/rooms/room.module.css'
import styles from './contact.module.css'

export const metadata: Metadata = { title: 'Contact', description: 'LinkedIn, GitHub, Kattis and recognition.' }

const LINKS: [string, string, string][] = [
  ['LinkedIn', site.links.linkedin, 'stephen-tee'],
  ['GitHub', site.links.github, 'Karma0151235'],
  ['Kattis', site.links.kattis, 'stephen-tee-wei-xin'],
]

export default function ContactRoom() {
  return (
    <>
      <TopBar room="Contact" />
      <main id="main" className={room.main}>
        <RoomHeader index="04 · the west door" title="Contact" lede="The quickest way in is a message on LinkedIn." />
        <ul className={styles.links}>
          {site.email && <li><span className={styles.k}>Email</span><CopyEmail email={site.email} /></li>}
          {LINKS.map(([k, href, v]) => (
            <li key={k}><span className={styles.k}>{k}</span><a href={href} target="_blank" rel="noreferrer">{v} ↗</a></li>
          ))}
          {site.resume && <li><span className={styles.k}>Résumé</span><a href={site.resume} download>PDF ↓</a></li>}
        </ul>
        <section className={styles.rec} aria-labelledby="rec">
          <h2 id="rec" className="eyebrow red">Recognition</h2>
          <ol>
            {recognition.map((a) => (
              <li key={a.title}><span className={styles.d}>{a.date}</span><span className={styles.t}>{a.title}</span><span className={styles.s}>{a.detail}</span></li>
            ))}
          </ol>
        </section>
        <Link href="/repository" className={styles.mark} aria-label="Repository">∗</Link>
      </main>
    </>
  )
}
