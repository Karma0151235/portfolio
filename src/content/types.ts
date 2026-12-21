import type { LogoId } from '@/logos'
import type { Vertical } from './verticals'

export const BUILDER_NAMES = [
  'city',
  'stack',
  'spineGate',
  'towers',
  'pipeline',
  'crowd',
  'scatter',
  'platform',
  'bridge',
  'gap',
  'strata', 'desks', 'sprints', 'boardroom', 'sources', 'agents', 'audience', 'route', 'tether', 'compare', 'signoff', 'upgrade', 'wayfind', 'system', 'floorplan', 'turntable', 'seesaw'] as const
export type BuilderName = (typeof BUILDER_NAMES)[number]

export type Vec3 = [number, number, number]

export type LabelSpec = {
  /** model-space point the leader line points at; may name a builder anchor instead */
  anchor: Vec3 | string
  value: string
  caption: string
  red?: boolean
  /** a small name tag sitting right on its point, moving with the drawing, instead of a chip at the edge with a leader */
  tag?: boolean
  /** which edge of the figure the chip keeps to */
  side: 'left' | 'right'
  /** the band the chip sits in, above or below the drawing; by default, whichever half of the drawing it points at */
  band?: 'top' | 'bottom'
  /** breaks a tie when the anchor sits mid-drawing (negative: above) */
  dy?: number
  /** progress (0..1) at which the label fades in */
  showAt?: number
}

export type FigureSpec = {
  builder: BuilderName
  params: Record<string, unknown>
  labels: LabelSpec[]
  caption: string
  /** what the sentence claims → what the drawing shows */
  brief?: string
  /** orthographic frustum height in world units */
  frustum?: number
}

export type Step = {
  heading: string
  /** supports **bold** and ==vermilion== marks */
  body: string
  figure: FigureSpec
}

export type Outcome = {
  value: number | string
  prefix?: string
  suffix?: string
  from?: number
  caption: string
}

export type ArchNode = {
  id: string
  label: string
  /** the real technology, as named in the repo */
  tech: string
  kind: 'source' | 'ui' | 'service' | 'store' | 'model'
  /** site grid: columns run with the request, rows sit beside it */
  col: number
  row?: number
  /** gets a margin callout in the drawing */
  callout?: boolean
}
export type Architecture = { nodes: ArchNode[]; edges: [string, string][]; path: string[]; caption: string }

export type Media = {
  live?: string
  video?: string
  post?: string
  repo?: string
  /** the repo is private: shown as a tag, not a link visitors would find a 404 behind */
  repoPrivate?: boolean
  /** evidence that real users used it, e.g. a feedback folder */
  proof?: string
}

export type Status = 'live' | 'playable' | 'prototype' | 'award'

export type Story = {
  slug: string
  kind: 'experience' | 'projects'
  index: string
  title: string
  org: string
  dates?: string
  /** what kind of role it was, shown as a tag (e.g. Internship) */
  term?: string
  event?: string
  lede: { text: string; highlight: string }
  steps: [Step, Step, Step]
  outcomes: Outcome[]
  flow: { category: string; outcome: string }
  /** projects: the industry it serves (one each, so it can carry a colour) */
  vertical?: Vertical
  /** projects: built for the public rather than a client; cuts across verticals */
  publicGood?: boolean
  media?: Media
  /** the product's real system, drawn as buildings on one site */
  architecture?: Architecture
  status?: Status
  /** organisation logos (experience: the employer) */
  logo?: LogoId[]
}

export type Stratum = {
  id: string
  school: string
  credential: string
  dates: string
  thickness: number
  /** the field it's in (washes its layer) and what kind of study it was, for the chips */
  field: 'Computer Science' | 'Theology' | 'Statistics' | 'General'
  kind: 'Degree' | 'Programme' | 'School'
  points: string[]
  /** logos shown beside the entry; omitted until artwork exists */
  logo?: LogoId[]
  /** the bodies it answers to (a church, a partner college, an accreditor), drawn smaller after its own marks */
  ties?: LogoId[]
  /** one line on those ties */
  note?: string
  /** its own site, for a place a reader may not know */
  site?: string
}

export type RepoItem = {
  slug: string
  title: string
  blurb: string
  year: string
  tags: string[]
  repo?: string
  /** the repo is private: shown as a tag, not a link */
  repoPrivate?: boolean
  link?: string
  /** iframe URL, loaded on click */
  embed?: string
}

export type Essay = { slug: string; title: string; dek: string; date: string; course: string; pages: number; pdf: string }

export type Award = {
  slug: string
  title: string
  /** short placing for the bay, e.g. "Top 10" */
  rank: string
  detail: string
  date: string
  /** organiser / sponsor / audience logos */
  logos: LogoId[]
  /** what was built or done there */
  blurb: string
  /** related story, e.g. /projects/finintel */
  story?: string
  /** what kind of event it was, and how it went, for the chips */
  kind: 'Hackathon' | 'Case competition' | 'Selective programme'
  place: 'Podium' | 'Top 10%' | 'Selected'
}
