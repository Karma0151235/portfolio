import type { Metadata } from 'next'
import { pageMeta } from '@/seo/meta'
import { work } from '@/content'
import { LOGOS } from '@/logos'
import { BayPlan, bayItems } from '@/rooms/BayPlan'
import { RoomHeader } from '@/rooms/RoomHeader'
import { Turntable, type TurntableFilter, type TurntableItem } from '@/rooms/Turntable'
import { VERTICALS, VERTICAL_NAMES } from '@/content/verticals'
import { TopBar } from '@/ui/TopBar'
import styles from '@/rooms/room.module.css'

export const metadata: Metadata = pageMeta({ path: '/projects', title: 'Projects', description: 'Six projects, from a multi-agent analyst for a bank to a public-works transparency portal, sorted by the industry they serve.' })

const fmt = (o: (typeof work)[number]['outcomes'][number]) => `${o.prefix ?? ''}${o.value}${o.suffix ?? ''}`

const items: TurntableItem[] = work.map((s) => ({
  slug: s.slug, href: `/${s.kind}/${s.slug}`, title: s.title, org: s.org.split(' · ')[0],
  num: fmt(s.outcomes[0]), cap: s.outcomes[0].caption,
  color: VERTICALS[s.vertical ?? 'Consumer & retail'],
  eyebrow: `${s.vertical ?? 'Consumer & retail'}${s.publicGood ? ' · Public good' : ''}`,
  logos: (s.logo ?? []).map((id) => LOGOS[id]),
}))

// the verticals, each washing its pillars in one colour, then the public-good thread that cuts across them
const verticals = VERTICAL_NAMES.filter((v) => work.some((s) => s.vertical === v))
const filters: TurntableFilter[] = [
  { name: 'All', ids: null },
  ...verticals.map((v, k) => ({ name: v, color: VERTICALS[v], ids: work.flatMap((s, i) => (s.vertical === v ? [i] : [])), sep: k === verticals.length - 1 })),
  { name: 'Public good', ids: work.flatMap((s, i) => (s.publicGood ? [i] : [])) },
]

export default function ProjectsRoom() {
  return (
    <>
      <TopBar room="Projects" />
      <main id="main" className={styles.main}>
        <RoomHeader index="the transept" title="Projects" lede="Six projects, each started from a real problem and judged by what it changed. Sort them by the industry they serve, or pick out the ones built for the public." />
        <Turntable name="Projects" items={items} filters={filters} fallback={<BayPlan items={bayItems(work, 'B')} columns={3} />} />
      </main>
    </>
  )
}
