import { experience, work } from '@/content'
import { site } from '@/content/site'
import { FooterSheet } from './FooterSheet'

/** room path → [series letter, sheet title]; stories take their room's letter and their place in it */
const ROOMS: Record<string, [string, string]> = {
  experience: ['A', 'Experience'], projects: ['B', 'Projects'], education: ['C', 'Education'], treasury: ['D', 'Treasury'],
  repository: ['E', 'Repository'], contact: ['F', 'Contact'], 'song-school': ['G', 'Song School'], 'tracing-floor': ['H', 'Tracing Floor'], 'lifting-yard': ['J', 'Lifting Yard'],
  chess: ['K', 'Chess Parlour'], almonry: ['L', 'Almonry'],
  resume: ['R', 'Résumé'], drawings: ['S', 'Drawing set'], privacy: ['P', 'Privacy'],
}

/** The quiet footer on every page but the plan: a hairline, the links, and one title-block line naming the sheet. */
export function Footer() {
  const sheets: Record<string, string> = {}
  for (const [room, [k, name]] of Object.entries(ROOMS)) sheets[`/${room}`] = `Sheet ${k}-00 · ${name}`
  for (const list of [experience, work]) list.forEach((s, i) => {
    sheets[`/${s.kind}/${s.slug}`] = `Sheet ${ROOMS[s.kind][0]}-${String(i + 1).padStart(2, '0')} · ${s.title}`
  })
  const d = new Date()
  const rev = `rev. ${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getFullYear()).slice(2)}`
  return <FooterSheet sheets={sheets} rev={rev} name={site.name} email={site.email} links={{ LinkedIn: site.links.linkedin, GitHub: site.links.github }} resume={site.resume} />
}
