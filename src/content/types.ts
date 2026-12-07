import type { LogoId } from '@/logos'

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
  'strata', 'desks', 'sprints', 'boardroom', 'sources', 'agents', 'audience', 'route', 'tether', 'compare', 'signoff', 'upgrade', 'wayfind'] as const
export type BuilderName = (typeof BUILDER_NAMES)[number]

export type Vec3 = [number, number, number]

export type LabelSpec = {
  /** model-space point the leader line points at; may name a builder anchor instead */
  anchor: Vec3 | string
  value: string
  caption: string
  red?: boolean
  side: 'left' | 'right'
  /** vertical offset of the chip from the anchor, px */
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

export type Media = { live?: string; video?: string; post?: string; repo?: string }

export type Status = 'live' | 'playable' | 'prototype' | 'award'

export type Story = {
  slug: string
  kind: 'experience' | 'work'
  index: string
  title: string
  org: string
  dates?: string
  event?: string
  lede: { text: string; highlight: string }
  steps: [Step, Step, Step]
  outcomes: Outcome[]
  flow: { category: string; outcome: string }
  media?: Media
  system?: string[]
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
  points: string[]
  /** logos shown beside the entry; omitted until artwork exists */
  logo?: LogoId[]
}

export type RepoItem = {
  slug: string
  title: string
  blurb: string
  year: string
  tags: string[]
  repo?: string
  link?: string
  /** iframe URL, loaded on click */
  embed?: string
}

export type Essay = { slug: string; title: string; dek: string; date: string; placeholder: boolean }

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
  /** related story, e.g. /work/finintel */
  story?: string
}
