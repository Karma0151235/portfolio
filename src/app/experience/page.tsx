import type { Metadata } from 'next'
import { experience } from '@/content'
import { BayPlan, bayItems } from '@/rooms/BayPlan'
import { RoomHeader } from '@/rooms/RoomHeader'
import { TopBar } from '@/ui/TopBar'
import styles from '@/rooms/room.module.css'

export const metadata: Metadata = { title: 'Experience', description: 'Three internships: moving a consultancy onto one HR platform, redesigning how a bank governs its biggest projects, and building AI proofs of concept for conglomerates.' }

export default function ExperienceRoom() {
  return (
    <>
      <TopBar room="Experience" />
      <main id="main" className={styles.main}>
        <RoomHeader index="the nave" title="Experience" lede="Three internships, each a bay of the nave: the problem I was handed, and what changed because of it." />
        <BayPlan items={bayItems(experience, 'A')} columns={3} years={['Jan – Apr 2025', 'Apr – Aug 2026', 'Oct – Dec 2026']} />
      </main>
    </>
  )
}
