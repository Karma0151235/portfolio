import type { Metadata } from 'next'
import { work } from '@/content'
import { FlowMap } from '@/flow/FlowMap'
import { RoomHeader } from '@/rooms/RoomHeader'
import { StoryIndex } from '@/rooms/StoryIndex'
import { TopBar } from '@/ui/TopBar'
import styles from '@/rooms/room.module.css'

export const metadata: Metadata = { title: 'Work' }

export default function WorkRoom() {
  return (
    <>
      <TopBar room="Work" />
      <main id="main" className={styles.main}>
        <RoomHeader index="02 · the transept" title="Work" lede="Six products, each started from a real problem and judged by what it changed. Anything marked live or playable runs right on its page." />
        <FlowMap
          heads={['PROBLEM SPACE', 'PRODUCT', 'OUTCOME']}
          categories={['Public sector', 'Finance', 'Retail ops', 'Education', 'Consumer']}
          outcomes={['Award-winning', 'Live & shipped', 'Prototype']}
          items={work.map((s) => ({ id: s.slug, label: s.title, category: s.flow.category, outcome: s.flow.outcome, status: s.status, href: `/work/${s.slug}` }))}
        />
        <StoryIndex stories={work} />
      </main>
    </>
  )
}
