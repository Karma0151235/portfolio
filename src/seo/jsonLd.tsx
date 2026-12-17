import { education, site, type Story } from '@/content'

/**
 * Structured data: the facts a search engine or an AI screening tool would otherwise have to guess from the
 * drawings. Every page carries the person and the site; a story page adds itself as an article by that person.
 */

const PERSON = `${site.url}/#person`
const WEBSITE = `${site.url}/#website`

export function personLd() {
  return {
    '@type': 'Person',
    '@id': PERSON,
    name: site.name,
    alternateName: 'Stephen Tee Wei Xin',
    url: site.url,
    jobTitle: 'Strategy, product and AI',
    description: 'From the business case to the build. I turn a business problem into a working product, and measure what it changed.',
    address: { '@type': 'PostalAddress', addressLocality: 'Kuala Lumpur', addressCountry: 'MY' },
    sameAs: Object.values(site.links),
    alumniOf: [...new Set(education.flatMap((e) => e.school.split(' & ')))].map((name) => ({ '@type': 'EducationalOrganization', name })),
    knowsAbout: ['Product management', 'Business strategy', 'Digital transformation', 'Project management office (PMO) operating models', 'Agentic AI', 'Software engineering', 'Statistics'],
  }
}

export function websiteLd() {
  return { '@type': 'WebSite', '@id': WEBSITE, url: site.url, name: site.name, author: { '@id': PERSON }, inLanguage: 'en' }
}

export function storyLd(s: Story) {
  const url = `${site.url}/${s.kind}/${s.slug}`
  const org = s.org.split(' · ')[0]
  return {
    '@type': 'Article',
    '@id': `${url}#story`,
    url,
    headline: `${s.title}, ${org}`,
    description: `${s.lede.text} ${s.lede.highlight}`,
    author: { '@id': PERSON },
    isPartOf: { '@id': WEBSITE },
    about: { '@type': 'Organization', name: org },
    ...(s.kind === 'experience' ? { articleSection: 'Experience' } : { articleSection: 'Projects' }),
  }
}

export function profileLd(path: string) {
  return { '@type': 'ProfilePage', '@id': `${site.url}${path}#page`, url: `${site.url}${path}`, mainEntity: { '@id': PERSON }, isPartOf: { '@id': WEBSITE } }
}

/** written into the page as data, never run; '<' is escaped so no text in it can close the tag */
export function JsonLd({ items }: { items: object[] }) {
  const data = { '@context': 'https://schema.org', '@graph': items }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}
