import type { Metadata } from 'next'
import { pageMeta } from '@/seo/meta'
import { DrawingSet, PDF, SHEETS } from '@/drawings/DrawingSet'
import styles from '@/drawings/drawings.module.css'
import { RoomHeader } from '@/rooms/RoomHeader'
import { TopBar } from '@/ui/TopBar'
import room from '@/rooms/room.module.css'

export const metadata: Metadata = pageMeta({
  path: '/drawings',
  title: 'Drawing set',
  description: `The portfolio as ${SHEETS.length} A3 sheets: every role and project with its numbers, recognition and education. Download it as a PDF.`,
})

export default function Drawings() {
  return (
    <>
      <div className={styles.screenOnly}>
        <TopBar room="Drawing set" />
        <main className={room.main}>
          <RoomHeader index="the drawing office" title="Drawing set"
            lede={`The whole portfolio as ${SHEETS.length} A3 sheets, the way an architect issues a building: a cover and index, then a sheet for every role and project, each with its title block. Made to be printed, forwarded or pinned up.`} />
        </main>
        <div className={styles.bar}>
          <a className={styles.download} href={PDF} download>Download the set · PDF ↓</a>
          <span className={styles.note}>{SHEETS.length} sheets · A3 landscape</span>
        </div>
      </div>
      <div id="main"><DrawingSet /></div>
    </>
  )
}
