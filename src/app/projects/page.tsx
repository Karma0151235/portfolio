import type { Metadata } from 'next'
import { work } from '@/content'
import { BayPlan, bayItems } from '@/rooms/BayPlan'
import { RoomHeader } from '@/rooms/RoomHeader'
import { TopBar } from '@/ui/TopBar'
import styles from '@/rooms/room.module.css'

export const metadata: Metadata = { title: 'Projects' }

export default function ProjectsRoom() {
  return (
    <>
      <TopBar room="Projects" />
      <main id="main" className={styles.main}>
        <RoomHeader index="02 · the transept" title="Projects" lede="Six projects, each started from a real problem and judged by what it changed. Anything marked live or playable runs right on its page." />
        <BayPlan items={bayItems(work, 'B')} columns={3} />
      </main>
    </>
  )
}
