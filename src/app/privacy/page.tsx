import type { Metadata } from 'next'
import { pageMeta } from '@/seo/meta'
import { site } from '@/content'
import { RoomHeader } from '@/rooms/RoomHeader'
import { TopBar } from '@/ui/TopBar'
import room from '@/rooms/room.module.css'
import styles from './privacy.module.css'

export const metadata: Metadata = pageMeta({ path: '/privacy', title: 'Privacy', description: 'What this site keeps about visitors, where it goes, and how to have it deleted.' })

const ROWS: [string, string, string][] = [
  ['Visits', 'When a visit began and which rooms were opened, under a random id this browser makes up. No name, no IP address.', 'Kept so past visits can walk the plan as figures. The total and today\'s count are shown on the plan.'],
  ['The hello', 'The name, role and email or phone number you choose to give, if you answer it.', 'Kept privately for Stephen and sent to his phone. Never shown on the site. The newest 500 are kept.'],
  ['A letter', 'The message, name and email or phone number you send from the Contact room. Your address is turned into a one-way code, only to limit how many can be sent in a day.', 'Kept privately so Stephen can reply, and sent to his phone. Never shown on the site. The newest 500 are kept.'],
  ['The bell', 'A note, if you write one. Your address is turned into a one-way code, only to stop the bell being rung too often.', 'Sent to Stephen\'s phone. If you offer it to the visitors\' book and he approves it, it appears there; unapproved notes lapse after 30 days.'],
  ['This browser', 'Your sound settings, whether you\'ve seen the hello, and your first name if you gave it, in local storage.', 'Stays on your device. Clearing site data removes it.'],
  ['Page views', 'Vercel Web Analytics: which pages are opened, from which country and kind of device. No cookies, nothing that identifies you.', 'Counted in aggregate, so Stephen can see which rooms people read.'],
]

export default function Privacy() {
  return (
    <>
      <TopBar room="Privacy" />
      <main id="main" className={room.main}>
        <RoomHeader index="the small print" title="Privacy" lede="This site sets no cookies and runs no ads. Here is everything it keeps, in plain terms." />
        <ol className={styles.rows}>
          {ROWS.map(([k, what, why], i) => (
            <li key={k}>
              <span className={styles.n}>{String(i + 1).padStart(2, '0')}</span>
              <h2 className={styles.k}>{k}</h2>
              <p>{what}</p>
              <p className={styles.why}>{why}</p>
            </li>
          ))}
        </ol>
        <section className={styles.ask}>
          <h2 className={styles.k}>Seeing or deleting what&apos;s kept</h2>
          <p>Email <a href={`mailto:${site.email}`}>{site.email}</a> with what you gave (your name, or the email or number you left) and Stephen will send you what&apos;s kept or delete it, usually within a week. This follows Malaysia&apos;s Personal Data Protection Act 2010.</p>
          <p className={styles.why}>Data is stored with Upstash (Redis) and Vercel, and phone alerts go through ntfy.{process.env.RESEND_API_KEY ? ' Letters reach his email through Resend.' : ''} Updated 28 December 2026.</p>
        </section>
      </main>
    </>
  )
}
