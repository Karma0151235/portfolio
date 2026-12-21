import type { Metadata } from 'next'
import { Home } from '@/home/Home'
import { JsonLd, profileLd } from '@/seo/jsonLd'
import { buildIndex } from '@/verger/search'
import Link from 'next/link'
import { education, experience } from '@/content'
import type { LogoId } from '@/logos'
import { Logo } from '@/ui/Logo'
import styles from '@/home/home.module.css'

// only the address: the preview (title, text, picture) is the layout's
export const metadata: Metadata = { alternates: { canonical: '/', types: { 'text/plain': '/resume.txt' } } }

/** the schools: the degrees, the current one first, then 42; each opening its own entry in Foundations. Crests are drawn larger and
 * finer than the marks beside them, so their detail stays legible */
const STUDIED: LogoId[] = ['um', 'lancaster', 'sunway', 'sptc', '42']
const CRESTS = new Set<LogoId>(['um', 'lancaster', 'sunway'])

/** where I've worked and studied, as outline logos, each a way into its story. Drawn here so no logo data ships to the plan */
function employers() {
  const school = (id: LogoId) => education.find((e) => e.logo?.includes(id))!
  return (
    <div className={styles.employers}>
      <span className={styles.employersLabel}>Worked at</span>
      <ul>
        {experience.filter((s) => s.logo?.length).map((s) => (
          <li key={s.slug}>
            <Link href={`/${s.kind}/${s.slug}`} data-pop title={`${s.title}, ${s.org.split(' · ')[0]}`}>
              <Logo id={s.logo![0]} strokeWidth={1} />
            </Link>
          </li>
        ))}
      </ul>
      <span className={styles.employersLabel}>Studied at</span>
      <ul>
        {STUDIED.map((id) => (
          <li key={id}>
            <Link href={`/education?open=${school(id).id}`} data-pop title={`${school(id).credential}, ${school(id).school.split(' (')[0]}`}>
              <Logo id={id} strokeWidth={CRESTS.has(id) ? 0.45 : 0.9} solid className={CRESTS.has(id) ? styles.crest : undefined} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Page() {
  // the verger's index is built here, on the server, so the plan's script carries only the words it searches
  return <>
    <JsonLd items={[profileLd('/')]} />
    <Home verger={buildIndex()} employers={employers()} />
  </>
}
