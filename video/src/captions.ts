/**
 * What the film says over each scene. Every line is taken from the site itself (the home page, the room pages and
 * the Tracing Floor's own description of the building); nothing here is a new claim.
 */
export const CROSSFADE = 12

export type SceneCaption = { eyebrow: string; text: string }

export const CAPTIONS: Record<string, SceneCaption | undefined> = {
  title: { eyebrow: 'The plan', text: 'The home page is a card model of a cathedral floor plan.' },
  orbit: { eyebrow: 'Each room is a section', text: 'Click a room and you are taken down into it.' },
  projects: { eyebrow: 'The transept · Projects', text: 'Six projects, each started from a real problem and judged by what it changed.' },
  experience: { eyebrow: 'The nave · Experience', text: 'Three internships: the problem I was handed, and what changed because of it.' },
  songschool: { eyebrow: 'The Song School', text: 'The music on every page plays from this turntable, synthesised in your browser.' },
  tracingfloor: { eyebrow: 'The Tracing Floor', text: 'Where the plans of the site itself are laid out, numbers and all.' },
  // the sun study is a transition: a day in fast motion, with no caption of its own
  sunstudy: undefined,
  visitors: { eyebrow: 'Visitors', text: 'Past visitors walk the plan. Ring the bell to leave a note.' },
  end: undefined,
}

export const OPENING = { eyebrow: 'A tour of', title: 'Stephen Tee', sub: 'From the business case to the build.' }
export const CLOSING = { title: 'Click any room to begin.', url: 'stephen-tee.vercel.app', credit: 'Music: “Baldachin” by Lee Rosevere (CC BY 4.0)' }
