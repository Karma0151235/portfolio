import type { Metadata } from 'next'
import { experience } from '@/content'
import { FlowMap } from '@/flow/FlowMap'
import { RoomHeader } from '@/rooms/RoomHeader'
import { StoryIndex } from '@/rooms/StoryIndex'
import { TopBar } from '@/ui/TopBar'
import styles from '@/rooms/room.module.css'

export const metadata: Metadata = { title: 'Experience' }

export default function ExperienceRoom() {
  return (
    <>
      <TopBar room="Experience" />
      <main id="main" className={styles.main}>
        <RoomHeader index="01 · the nave" title="Experience" lede="Three roles, each a problem I was handed and what changed because of it. Trace one through, or open it." />
        <FlowMap
          heads={['SECTOR', 'ROLE', 'WHAT CHANGED']}
          categories={['Operations', 'Banking', 'Enterprise AI']}
          outcomes={['Adoption', 'Operating model', 'Executive buy-in']}
          items={experience.map((s) => ({ id: s.slug, label: s.org.split(' · ')[0].replace(' Sdn. Bhd.', '').replace(' Group', ''), category: s.flow.category, outcome: s.flow.outcome, href: `/experience/${s.slug}` }))}
          height={220}
        />
        <StoryIndex stories={experience} />
      </main>
    </>
  )
}
