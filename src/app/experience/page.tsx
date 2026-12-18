import type { Metadata } from 'next'
import { pageMeta } from '@/seo/meta'
import { experience } from '@/content'
import { LOGOS } from '@/logos'
import { BayPlan, bayItems } from '@/rooms/BayPlan'
import { RoomHeader } from '@/rooms/RoomHeader'
import { Turntable, type TurntableFilter, type TurntableItem } from '@/rooms/Turntable'
import { TopBar } from '@/ui/TopBar'
import styles from '@/rooms/room.module.css'

export const metadata: Metadata = pageMeta({ path: '/experience', title: 'Experience', description: 'Three internships: moving a consultancy onto one HR platform, redesigning how a bank governs its biggest projects, and building AI proofs of concept for conglomerates.' })

/** the industry each role sat in, and what kind of firm it was (on the caption) */
const INDUSTRY = { Consulting: '#B07D1E', Banking: '#1F3FBF', Technology: '#2E7A57' } as const
const ROLE: Record<string, { industry: keyof typeof INDUSTRY; firm: string }> = {
  junzo: { industry: 'Consulting', firm: 'SAP consulting' },
  ambank: { industry: 'Banking', firm: 'Enterprise project office' },
  axium: { industry: 'Technology', firm: 'AI startup' },
}
const KINDS = ['Internship', 'Full-time', 'Other'] as const
const kindOf = (term?: string) => (term === 'Internship' ? 'Internship' : term === 'Full-time' ? 'Full-time' : 'Other')
const fmt = (o: (typeof experience)[number]['outcomes'][number]) => `${o.prefix ?? ''}${o.value}${o.suffix ?? ''}`

const items: TurntableItem[] = experience.map((s) => {
  const r = ROLE[s.slug] ?? { industry: 'Technology', firm: '' }
  return {
    slug: s.slug, href: `/${s.kind}/${s.slug}`, title: s.title, org: [s.org.split(' · ')[0], r.firm].filter(Boolean).join(' · '),
    num: fmt(s.outcomes[0]), cap: s.outcomes[0].caption,
    color: INDUSTRY[r.industry], eyebrow: `${r.industry} · ${kindOf(s.term)}`,
    logos: (s.logo ?? []).map((id) => LOGOS[id]), date: s.dates, name: s.org.split(' · ')[0].replace(/ Sdn\. Bhd\.$/, ''),
  }
})

const industries = (Object.keys(INDUSTRY) as (keyof typeof INDUSTRY)[]).filter((k) => experience.some((s) => ROLE[s.slug]?.industry === k))
const filters: TurntableFilter[] = [
  { name: 'All', ids: null },
  ...industries.map((k, n) => ({ name: k, color: INDUSTRY[k], ids: experience.flatMap((s, i) => (ROLE[s.slug]?.industry === k ? [i] : [])), sep: n === industries.length - 1 })),
  ...KINDS.map((k) => { const ids = experience.flatMap((s, i) => (kindOf(s.term) === k ? [i] : [])); return { name: k, ids, count: ids.length } }),
]

export default function ExperienceRoom() {
  return (
    <>
      <TopBar room="Experience" />
      <main id="main" className={styles.main}>
        <RoomHeader index="the nave" title="Experience" lede="Three internships, standing along the nave in the order they happened: the problem I was handed, and what changed because of it." />
        <Turntable name="Experience" layout="row" items={items} filters={filters}
          fallback={<BayPlan items={bayItems(experience, 'A')} columns={3} years={['Jan – Apr 2025', 'Apr – Aug 2026', 'Oct – Dec 2026']} />} />
      </main>
    </>
  )
}
