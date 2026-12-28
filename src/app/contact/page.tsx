import type { Metadata } from 'next'
import { pageMeta } from '@/seo/meta'
import Link from 'next/link'
import { LetterForm } from '@/contact/LetterForm'
import { site } from '@/content'
import { RoomHeader } from '@/rooms/RoomHeader'
import { CopyEmail } from '@/ui/CopyEmail'
import { TopBar } from '@/ui/TopBar'
import room from '@/rooms/room.module.css'
import styles from './contact.module.css'

export const metadata: Metadata = pageMeta({ path: '/contact', title: 'Contact', description: 'Write to Stephen Tee, or reach him by email, LinkedIn, GitHub and Kattis.' })

const LINKS: [string, string, string][] = [
  ['LinkedIn', site.links.linkedin, 'stephen-tee'],
  ['GitHub', site.links.github, 'Karma0151235'],
  ['Kattis', site.links.kattis, 'stephen-tee-wei-xin'],
]

export default function ContactRoom() {
  return (
    <>
      <TopBar room="Contact" />
      <main id="main" className={`${room.main} ${styles.page}`}>
        <RoomHeader index="the west door" title="Contact" lede="I’m always glad to talk about strategy, consulting or product, and I’m usually building something on the side. If you have a problem worth solving, write to me here." />
        <div className={styles.letter}><LetterForm email={site.email} /></div>
        <ul className={styles.links}>
          {site.email && <li><span className={styles.k}>Email</span><CopyEmail email={site.email} /></li>}
          {LINKS.map(([k, href, v]) => (
            <li key={k}><span className={styles.k}>{k}</span><a href={href} target="_blank" rel="noreferrer">{v} ↗</a></li>
          ))}
          {site.resume && <li><span className={styles.k}>Résumé</span><span><Link href="/resume" data-pop>the sheet →</Link><span className={styles.sep}> · </span><a href={site.resume} download>PDF ↓</a></span></li>}
        </ul>
        <div className={styles.rest}>
        <p className={styles.rec}><Link href="/treasury" data-pop>Recognition lives in the Treasury: six placings and selections →</Link></p>
        <Link href="/repository" data-pop className={styles.mark} aria-label="Repository">∗</Link>
        </div>
      </main>
    </>
  )
}
