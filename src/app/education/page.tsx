import type { Metadata } from 'next'
import { Foundations } from '@/education/Foundations'
import { RoomHeader } from '@/rooms/RoomHeader'
import { TopBar } from '@/ui/TopBar'
import styles from '@/rooms/room.module.css'

export const metadata: Metadata = { title: 'Education', description: 'Computer science, theology and statistics: what the rest of the building stands on.' }

export default function EducationRoom() {
  return (
    <>
      <TopBar room="Education" />
      <main id="main" className={styles.main}>
        <RoomHeader index="03 · the choir" title="Foundations" lede="Computer science, theology and statistics. Not a list of degrees: the ground the rest of the building stands on, cut in section." />
        <Foundations />
      </main>
    </>
  )
}
