import type { Metadata } from 'next'
import { pageMeta } from '@/seo/meta'
import { RoomHeader } from '@/rooms/RoomHeader'
import { Shelf } from '@/repository/Shelf'
import { TopBar } from '@/ui/TopBar'
import styles from '@/rooms/room.module.css'

export const metadata: Metadata = pageMeta({ path: '/repository', title: 'Repository', description: 'The chapter house: essays and everything else I have built.' })

export default function RepositoryRoom() {
  return (
    <>
      <TopBar room="Repository" />
      <main id="main" className={styles.main}>
        <RoomHeader index="the chapter house" title="Repository" lede="You found the quiet room. The essays and the rest of the work live here, drafts and side projects included." />
        <Shelf />
      </main>
    </>
  )
}
