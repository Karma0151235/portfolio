import type { Metadata } from 'next'
import { work } from '@/content'
import { LOGOS } from '@/logos'
import { BayPlan, bayItems } from '@/rooms/BayPlan'
import { RoomHeader } from '@/rooms/RoomHeader'
import { Turntable, type TurntableItem } from '@/rooms/Turntable'
import { TopBar } from '@/ui/TopBar'
import styles from '@/rooms/room.module.css'

export const metadata: Metadata = { title: 'Projects', description: 'Six projects, from a multi-agent analyst for a bank to a public-works transparency portal, sorted by the industry they serve.' }

const fmt = (o: (typeof work)[number]['outcomes'][number]) => `${o.prefix ?? ''}${o.value}${o.suffix ?? ''}`

const items: TurntableItem[] = work.map((s) => ({
  slug: s.slug, href: `/${s.kind}/${s.slug}`, title: s.title, org: s.org.split(' · ')[0],
  num: fmt(s.outcomes[0]), cap: s.outcomes[0].caption,
  vertical: s.vertical ?? 'Consumer & retail', publicGood: !!s.publicGood,
  logos: (s.logo ?? []).map((id) => LOGOS[id]),
}))

export default function ProjectsRoom() {
  return (
    <>
      <TopBar room="Projects" />
      <main id="main" className={styles.main}>
        <RoomHeader index="the transept" title="Projects" lede="Six projects, each started from a real problem and judged by what it changed. Sort them by the industry they serve, or pick out the ones built for the public." />
        <Turntable items={items} fallback={<BayPlan items={bayItems(work, 'B')} columns={3} />} />
      </main>
    </>
  )
}
