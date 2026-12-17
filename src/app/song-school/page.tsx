import type { Metadata } from 'next'
import { pageMeta } from '@/seo/meta'
import { RoomHeader } from '@/rooms/RoomHeader'
import { SongSchool } from '@/songschool/SongSchool'
import { TopBar } from '@/ui/TopBar'
import styles from '@/rooms/room.module.css'

export const metadata: Metadata = pageMeta({ path: '/song-school', title: 'Song School', description: 'Where the music on this site comes from: twenty out-of-copyright tunes on one quiet piano. Pick a record, set how loud.' })

export default function SongSchoolRoom() {
  return (
    <>
      <TopBar room="Song School" />
      <main id="main" className={styles.main}>
        <RoomHeader index="the song school" title="Song School"
          lede="Where a cathedral's choir learns its music. The music you hear on every page plays from this turntable: pick a record from the crate and an instrument to play it on, and it stays on, verse after verse, until you change it." />
        <SongSchool />
      </main>
    </>
  )
}
