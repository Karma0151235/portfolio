/**
 * What the film says over each scene. Every line is taken from the site itself (the home page, the room pages and
 * the Tracing Floor's own description of the building); nothing here is a new claim.
 */
export const CROSSFADE = 12

/** `until`: the frame the caption is gone by (else it stays the whole scene); `right`: kept clear of what is bottom left */
export type SceneCaption = { eyebrow: string; text: string; until?: number; right?: boolean }

export const CAPTIONS: Record<string, SceneCaption | undefined> = {
  title: { eyebrow: 'Stephen Tee · Kuala Lumpur', text: 'I turn a business problem into a working product, and measure what it changed.' },
  turn: { eyebrow: 'The plan is the menu', text: 'The home page is a card model of a cathedral. Drag it to turn it.' },
  enter: { eyebrow: 'Each room is a section', text: 'Click a room and you are taken down into it.' },
  verger: { eyebrow: 'The verger', text: 'Ask about the work in plain words. He points you to the room.', right: true },
  palette: { eyebrow: '⌘K', text: 'Or go straight to any room or story.', until: 140 },
  song: { eyebrow: 'The Song School', text: "The site's music plays from a turntable. Pick a record and it plays live in your browser.", right: true },
  ink: { eyebrow: 'Dark mode', text: 'Flip the switch and the new look spreads out of it as ink.', until: 170 },
  visitors: { eyebrow: 'Visitors', text: 'Past visitors walk the plan. Ring the bell to leave a note.' },
  end: undefined,
}

export const OPENING = { eyebrow: 'A one-minute tour of', title: 'Stephen Tee', sub: 'From the business case to the build.' }
export const CLOSING = { title: 'Click any room to begin.', url: 'stephen-tee.vercel.app', credit: 'Music: “Baldachin” by Lee Rosevere (CC BY 4.0)' }
