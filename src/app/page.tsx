import type { Metadata } from 'next'
import { Home } from '@/home/Home'
import { JsonLd, profileLd } from '@/seo/jsonLd'
import { buildIndex } from '@/verger/search'
import Link from 'next/link'
import { experience } from '@/content'
import { Logo } from '@/ui/Logo'
import styles from '@/home/home.module.css'

// only the address: the preview (title, text, picture) is the layout's
export const metadata: Metadata = { alternates: { canonical: '/', types: { 'text/plain': '/resume.txt' } } }

/** where I've worked, as their outline logos, each a way into its story. Drawn here so no logo data ships to the plan */
function employers() {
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
