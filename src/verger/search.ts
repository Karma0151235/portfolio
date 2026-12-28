/**
 * The verger: the guide who knows the building. It answers a visitor's question from the site's own words, never
 * anyone else's, by finding the rooms and bays that speak to it. No AI model: a small search over the stories,
 * awards and studies, so it can't invent anything and costs nothing to run.
 */
import { education, experience, recognition, site, work } from '@/content'
import type { Outcome, Story } from '@/content/types'
import type { RoomId } from '@/home/plan'

export type Entry = {
  id: string
  room: RoomId
  href: string
  /** the citation chip, e.g. "Projects · Aegis" */
  cite: string
  /** the name used when several entries answer together */
  name: string
  /** two or three sentences; ==vermilion== and **bold** marks as in the stories */
  answer: string
  /** weighted search text: the strong field counts three times */
  strong: string
  text: string
}

const plain = (s: string) => s.replace(/==|\*\*/g, '')
/** "AmBank Group · Enterprise Project Management Office" → "AmBank"; "Junzo Sdn. Bhd." → "Junzo" */
const short = (org: string) => org.split(' · ')[0].replace(/ (Sdn\. Bhd\.|Industries Group|Group)$/, '')
const fig = (o: Outcome) => `${o.prefix ?? ''}${o.value}${o.suffix ?? ''}`

function storyEntry(s: Story): Entry {
  const exp = s.kind === 'experience'
  const where = exp ? `${s.title} at ${short(s.org)}${s.term ? ` (${s.term.toLowerCase()}, ${s.dates})` : ''}` : `${s.title}, ${/^[A-Z]{2}/.test(s.org) ? s.org : s.org.charAt(0).toLowerCase() + s.org.slice(1)}`
  const lede = `${s.lede.text} ==${s.lede.highlight}==`
  return {
    id: `${s.kind}/${s.slug}`, room: s.kind, href: `/${s.kind}/${s.slug}`,
    cite: `${exp ? 'Experience' : 'Projects'} · ${exp ? short(s.org) : s.title}`,
    name: exp ? `his role at ${short(s.org)}` : s.title,
    answer: `**${where}.** In his words: “${lede}”`,
    strong: `${s.title} ${s.org} ${s.slug} ${s.event ?? ''} ${s.term ?? ''} ${s.flow.category} ${exp ? 'experience work job role' : 'project built product'}`,
    text: [
      s.lede.text, s.lede.highlight, s.flow.outcome,
      ...s.steps.flatMap((st) => [st.heading, plain(st.body)]),
      ...s.outcomes.map((o) => `${fig(o)} ${o.caption}`),
      ...(s.architecture?.nodes.map((n) => `${n.label} ${n.tech}`) ?? []),
    ].join(' '),
  }
}

export function buildIndex(): Entry[] {
  const stories = [...experience, ...work].map(storyEntry)
  const awards: Entry[] = recognition.map((a) => ({
    id: `award/${a.slug}`, room: 'treasury', href: a.story ?? '/treasury',
    cite: `Treasury · ${a.title.replace(/ (Regional Hackathon|Kuala Lumpur|Workshop & Case Day)$/, '')}`,
    name: a.title.replace(/ (Regional Hackathon|Kuala Lumpur|Workshop & Case Day|Ace the Case)$/, ''),
    answer: `**${a.title}**, ${a.date}: ==${a.detail}==. ${a.blurb}`,
    strong: `${a.title} ${a.rank} ${a.detail} award won prize placing hackathon competition recognition`,
    text: a.blurb,
  }))
  const studies: Entry[] = education.map((e) => ({
    id: `education/${e.id}`, room: 'education', href: '/education',
    cite: `Education · ${e.school.split(' (')[0].replace(' & Sunway University', '')}`, name: e.school.split(' (')[0].replace(' & Sunway University', ''),
    answer: `**${e.credential}, ${e.school}** (${e.dates}). ${e.points.join('. ')}.`,
    strong: `${e.school} ${e.credential} education study studied degree school university${e.kind === 'School' ? ' igcse secondary high school o-levels' : ''}`,
    text: e.points.join(' '),
  }))
  const firsts = experience.map((s) => `${short(s.org)}: ==${fig(s.outcomes[0])}== ${s.outcomes[0].caption.toLowerCase()}`)
  const about: Entry[] = [
    {
      id: 'about', room: 'experience', href: '/experience', cite: 'Experience · all three roles', name: 'About',
      answer: `**${site.name} turns a business problem into a working product, and measures what it changed.** He works across strategy, product and AI in Kuala Lumpur: three internships, ${work.length} products built, and ${recognition.length} placings. The numbers he is proudest of: ${firsts.join('; ')}.`,
      strong: 'who about stephen tee summary overview background strengths best hire why good strong fit role product manager consulting strategy impact results proud',
      text: 'business problem working product measure strategy product ai kuala lumpur',
    },
    {
      id: 'contact', room: 'contact', href: '/contact', cite: 'Contact', name: 'Contact',
      answer: `**Write to him at ${site.email}**, or find him on LinkedIn. His résumé is on the Contact page too.`,
      strong: 'contact email reach hire talk message linkedin resume cv phone get in touch',
      text: 'contact email linkedin resume',
    },
    {
      id: 'drawings', room: 'experience', href: '/drawings', cite: 'Drawing set · PDF', name: 'Drawing set',
      answer: '**The whole portfolio is also a set of A3 drawings**: a sheet for every role and project, ready to print or forward.',
      strong: 'drawing set pdf print download sheets portfolio',
      text: 'drawing set pdf print download',
    },
    {
      id: 'site', room: 'tracingfloor', href: '/tracing-floor', cite: 'Tracing Floor', name: 'Tracing Floor',
      answer: '**This building was designed on the Tracing Floor**: how the site was planned, drawn and built, from the plan to the sound.',
      strong: 'site website portfolio design designed built made how this tracing floor',
      text: 'design process plan build three model',
    },
    {
      id: 'music', room: 'songschool', href: '/song-school', cite: 'Song School', name: 'Song School',
      answer: '**The music comes from the Song School**: choose the record and the instrument there, piano, harp or organ.',
      strong: 'music song school sound piano organ harp hymn record',
      text: 'music sound instrument',
    },
    {
      id: 'lifting', room: 'liftingyard', href: '/lifting-yard', cite: 'Lifting Yard', name: 'Lifting Yard',
      answer: '**He powerlifts, and keeps a log of all of it**: best lifts of 190 kg squat, 120 kg bench and 220 kg deadlift, with every session since May 2023 in the Lifting Yard.',
      strong: 'powerlifting lifting gym hobby hobbies squat bench deadlift strength training sport fitness outside work',
      text: 'powerlifting barbell coach meet competition log',
    },
    {
      id: 'chess', room: 'chess', href: '/chess', cite: 'Chess Parlour', name: 'Chess Parlour',
      answer: '**You can play chess here**: against Stockfish, running in your own browser, at four levels, with what it is thinking drawn on the board.',
      strong: 'chess game play stockfish engine board parlour fun',
      text: 'opponent level novice monk prior abbot',
    },
    {
      id: 'almonry', room: 'almonry', href: '/almonry', cite: 'Almonry', name: 'Almonry',
      answer: '**There is a free PDF editor in the Almonry**: change, sign, merge, split and fill in PDFs. The files never leave your browser.',
      strong: 'pdf editor tool tools free useful edit merge split sign fill form almonry',
      text: 'document pages adobe acrobat utility',
    },
  ]
  return [...about, ...stories, ...awards, ...studies]
}

const STOP = new Set('a an the and or of to in on at for with by from is are was were be been do does did has have had he his him i me my you your it its this that what which who whom how why when where can could would should will any some about tell show give me there their they them as into than then so if not no yes ever much many more most very just also please write explain describe list know say'.split(' '))
// a visitor's words for what the site calls something else
const SYN: Record<string, string[]> = {
  bank: ['ambank', 'banking'], banks: ['ambank', 'banking'], finance: ['financial', 'ambank', 'banking'], fintech: ['financial', 'banking'],
  ai: ['agents', 'agent', 'model', 'llm', 'copilot', 'nemotron', 'rag'], llm: ['agents', 'model'], ml: ['model', 'statistics'], agent: ['agents'],
  consulting: ['strategy', 'transformation', 'case', 'oliver', 'accenture'], consultant: ['consulting', 'strategy'], strategy: ['strategic', 'transformation'],
  pm: ['product', 'manager'], product: ['products'], manage: ['management', 'project'], leadership: ['leader', 'leadership', 'directed'],
  won: ['award', 'placing'], win: ['award'], wins: ['award'], awards: ['award'], prizes: ['award'], competition: ['hackathon'], hackathons: ['hackathon'],
  study: ['education', 'degree'], studied: ['education'], university: ['education'], degree: ['education'], gpa: ['cgpa'], school: ['education'],
  code: ['built', 'engineer', 'stack'], coding: ['built', 'engineer'], engineering: ['engineer', 'built'], build: ['built'], made: ['built'],
  health: ['ambulance', 'hospital'], medical: ['ambulance', 'hospital'], emergency: ['ambulance', 'dispatch', '999'],
  hr: ['hrms'], email: ['contact'], cv: ['resume'], résumé: ['resume'], hire: ['contact', 'about'], impact: ['outcomes', 'adoption'], results: ['impact'],
}
const stem = (w: string) => w.length > 4 ? w.replace(/(ing|ies|es|ed|s)$/, (m) => (m === 'ies' ? 'y' : '')) : w
const words = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').match(/[a-z0-9]+/g) ?? []

type Doc = { e: Entry; strong: Set<string>; text: Set<string> }
const docsOf = new WeakMap<Entry[], Doc[]>()
const docs = (index: Entry[]) => {
  let d = docsOf.get(index)
  if (!d) docsOf.set(index, (d = index.map((e) => ({ e, strong: new Set(words(e.strong).map(stem)), text: new Set(words(`${e.text} ${plain(e.answer)}`).map(stem)) }))))
  return d
}
const has = (set: Set<string>, t: string) => set.has(t) || (t.length >= 4 && [...set].some((w) => w.startsWith(t)))

export type Reply = { answer: string; entries: Entry[]; rooms: RoomId[]; known: boolean }

export function ask(index: Entry[], question: string): Reply {
  const ds = docs(index)
  const terms = new Map<string, number>()
  for (const w of words(question)) {
    if (STOP.has(w)) continue
    terms.set(stem(w), Math.max(terms.get(stem(w)) ?? 0, 1))
    for (const s of SYN[w] ?? SYN[stem(w)] ?? []) if (!terms.has(stem(s))) terms.set(stem(s), 0.7)
  }
  const scored = ds.map((d) => {
    let score = 0
    for (const [t, w] of terms) {
      const df = ds.filter((x) => has(x.strong, t) || has(x.text, t)).length
      if (!df) continue
      const idf = Math.log(1 + ds.length / df)
      score += w * idf * (has(d.strong, t) ? 3 : has(d.text, t) ? 1 : 0)
    }
    return { e: d.e, score }
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score)

  // a question with nothing but small words ("who is he?", "what does he do?") is a question about him
  if (!terms.size && words(question).length) return answerWith([ds[0].e], ds[0].e.answer)
  const top = scored[0]
  if (!top || top.score < 2.2) {
    return {
      known: false, entries: [], rooms: [],
      answer: 'I only know this building, I’m afraid. Ask me about his roles, what he has built, what he has won, or where he studied.',
    }
  }
  const close = scored.filter((x) => x.score >= top.score * 0.5).slice(0, 4).map((x) => x.e)
  const entries = close.length > 1 ? close.slice(0, 3) : scored.slice(0, 3).filter((x) => x.score >= top.score * 0.35).map((x) => x.e)
  const named = close.filter((e) => !GENERAL.has(e.id))
  if (named.length >= 3) {
    const names = named.map((e) => e.name)
    return answerWith(entries, `${named.length} places in the building answer that: **${names.slice(0, -1).join(', ')} and ${names.at(-1)}**. The closest: ${top.e.answer}`, close)
  }
  return answerWith(entries, top.e.answer, close)
}

/** entries that speak for the whole building, not one bay: never listed by name */
const GENERAL = new Set(['about', 'contact', 'drawings', 'site', 'music'])
const answerWith = (entries: Entry[], answer: string, lit = entries): Reply =>
  ({ known: true, entries, answer, rooms: [...new Set(lit.map((e) => e.room))] })
