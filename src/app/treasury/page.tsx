import type { Metadata } from 'next'
import { pageMeta } from '@/seo/meta'
import Image from 'next/image'
import { recognition } from '@/content'
import { RoomHeader } from '@/rooms/RoomHeader'
import { AwardPlan } from '@/treasury/AwardPlan'
import { AWARD_PHOTOS } from '@/treasury/photos'
import { TopBar } from '@/ui/TopBar'
import { VisitorsBook } from '@/bell/VisitorsBook'
import { Logo } from '@/ui/Logo'
import styles from '@/rooms/room.module.css'

export const metadata: Metadata = pageMeta({ path: '/treasury', title: 'Treasury', description: 'Recognition: hackathons, case competitions and selections, with who ran them.' })

export default function TreasuryRoom() {
  return (
    <>
      <TopBar room="Treasury" />
      <main id="main" className={styles.main}>
        <RoomHeader index="the treasury" title="Treasury" lede="Where a cathedral keeps what it was given: six placings and selections, each with the people who ran it. Sort them by the kind of event, or open a bay for what happened there." />
        <AwardPlan awards={recognition}
          bayMarks={Object.fromEntries(recognition.map((a) => [a.slug, a.logos.map((l) => <Logo key={l} id={l} strokeWidth={0.7} />)]))}
          panelMarks={Object.fromEntries(recognition.map((a) => [a.slug, a.logos.map((l) => <Logo key={l} id={l} strokeWidth={0.7} />)]))}
          photos={Object.fromEntries(Object.entries(AWARD_PHOTOS).map(([slug, p]) => [slug,
            <Image key={slug} src={p.src} alt={p.alt} placeholder="blur" sizes="(max-width: 760px) 92vw, 46vw" />]))} />
        <VisitorsBook />
      </main>
    </>
  )
}
