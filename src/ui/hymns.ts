/**
 * Hymn tunes for the background piano. Each melody is kept as the LilyPond text of a published score
 * (relative mode, as engraved), so it can be checked note for note against its source; a small parser
 * reads it, a harmoniser chooses one chord per span from the key's own triads, and the arranger sets each
 * verse slowly and sparsely: rolled open chords, the tune in the middle of the keyboard, room to breathe.
 * Tunes only, no texts; all long out of copyright.
 */

import SCORES from './scores.json'

/** a score's other parts, from LilyPond's reading of it (scripts/scores.py): [start, length, pitch], whole notes */
type Parts = { from: number[]; notes: number[][] }

export type Note = { midi: number | null; at: number; dur: number; hold?: boolean; breath?: boolean }
export type Hymn = {
  id: string
  title: string
  /** where the notes were taken from */
  source: string
  /** LilyPond, relative mode; `[[ … ]]x2` repeats a passage as engraved once */
  lily: string
  /** the note \relative starts from, e.g. "c'" */
  from: string
  /** key: tonic pitch class (C = 0) and mode */
  tonic: number
  minor: boolean
  /** seconds per whole note, at an ordinary hymn tempo */
  whole: number
  /** a mode other than plain major/minor, as semitones above the tonic (e.g. Dorian) */
  scale?: number[]
  /** span of one chord, in whole notes, and how far into the tune the first full span starts */
  span: number
  pickup?: number
  colour: string
  /**
   * how the accompaniment moves, so each song keeps its own character on the one quiet piano:
   * air: rolled chords, verses varied (the default) · chorale: held block chords, as a choir would sing
   * lullaby: chords rocked out one note per beat · dance: a bass note, then light chords on the other beats
   */
  style?: 'air' | 'chorale' | 'lullaby' | 'dance'
  /** one beat, in whole notes (a quarter by default; a dotted quarter for 6/8 and 9/8) */
  beat?: number
}

export const HYMNS: Hymn[] = [
  // two folk airs first: the site opens on something gentle and familiar, not obviously churchy
  {
    id: 'londonderry-air',
    title: 'Londonderry Air',
    source: 'Wikipedia, "Londonderry Air", melody as engraved there (Petrie collection, 1855)',
    from: "c'",
    lily: `d8 es f g4. f8 g c bes g f es c4 r8 es g as bes4. c8 bes g es g f2 r8 d es f
      g4. f8 g c bes g f es c b c d es f g4. as8 g f es f es2 r8 \\breathe bes' c d
      es4. d8 d c bes g bes g es4 r8 bes' c d es4. d8 d c bes g f2 r8 \\breathe bes bes bes
      g'4. f8 f es c es bes g es4 r8 d es f g c bes g f es c d es2~ es8`,
    tonic: 3, minor: false, whole: 3.4, span: 0.5, pickup: 0.375, colour: '#2e7d4f',
  },
  {
    id: 'scarborough-fair',
    title: 'Scarborough Fair',
    source: 'Wikipedia, "Scarborough Fair (ballad)", traditional Dorian tune as engraved there',
    from: "c'",
    lily: `d2 d4 a'8 a4. a4 e4. f8 e4 d2. \\breathe r4 a' c d2 c4 a b g a2 d4 \\breathe
      d2 d4 c2 a4 a g f e2. \\breathe d2 a'4 g2 f4 e d c d2.`,
    tonic: 2, minor: true, scale: [0, 2, 3, 5, 7, 9, 10], whole: 2.1, span: 0.75, colour: '#7a8a5a', style: 'lullaby',
  },
  {
    id: 'veni-emmanuel',
    title: 'Veni Emmanuel',
    source: 'Wikipedia, "O Come, O Come, Emmanuel", melody as engraved there (Helmore, 1851)',
    from: "c'",
    lily: `e2 g b b b a c b a g \\breathe
      a b g e g a fis e d e1. \\breathe
      a2 a e e fis g1 fis2 e d1. \\breathe
      g2 a b b b a c b a g1. \\breathe
      d'2 d1 r2 b2 b1 r2 \\breathe
      b2 a c b a g a b g e g a fis e d e1.`,
    tonic: 4, minor: true, whole: 1.6, span: 1, colour: '#5b3a8c', style: 'chorale',
  },
  {
    id: 'stille-nacht',
    title: 'Stille Nacht',
    source: 'Wikipedia, "Silent Night", contemporary melody as engraved there (Gruber, 1818)',
    from: "c''",
    lily: `g8. a16 g8 e4. \\breathe g8. a16 g8 e4. \\breathe d'4 d8 b4. \\breathe c4 c8 g4. \\breathe
      a4 a8 c8. b16 a8 g8. a16 g8 e4. \\breathe a4 a8 c8. b16 a8 g8. a16 g8 e4. \\breathe
      d'4 d8 f8. d16 b8 c4. e4 r8 \\breathe c8. g16 e8 g8. f16 d8 c4.~ c4 r8`,
    tonic: 0, minor: false, whole: 2.53, span: 0.375, colour: '#c9a227', style: 'lullaby', beat: 0.375,
  },
  {
    id: 'kings-of-orient',
    title: 'Kings of Orient',
    source: 'Wikipedia, "We Three Kings", soprano as engraved there (Hopkins, 1857)',
    from: "c''",
    lily: `[[ b4 a8 g4 e8 fis g fis e4 r8 ]]x2 \\breathe
      g4 g8 a4 a8 b4 b8 d c b a b a g4 fis8 e4 r8 \\breathe
      fis4\\fermata a8 [[ g4 g8 g4 d8 g4 e8 g4 r8 ]]x2 \\breathe
      g4 g8 a4 b8 c4 b8 a4 b8 \\breathe g4 g8 g4 d8 g4 e8 g4.`,
    tonic: 4, minor: true, whole: 2.67, span: 0.375, colour: '#c9a227', style: 'chorale',
  },
  {
    id: 'rockingham',
    title: 'Rockingham',
    source: 'Wikipedia, "When I Survey the Wondrous Cross", melody as engraved there (Miller, 1790)',
    from: "c'",
    lily: `d2 fis g e d1 fis2 a1 b2 a1 \\breathe a2 d1 cis2 b1 a2 a g fis fis e \\breathe
      e a1 b2 cis1 a2 d fis, gis a1 \\breathe d,2 g1 fis2 e1 d2 d4 e fis2 e d1`,
    tonic: 2, minor: false, whole: 1.5, span: 0.5, colour: '#5b3a8c', style: 'chorale',
  },
  {
    id: 'passion-chorale',
    title: 'Passion Chorale',
    source: 'Wikipedia, "O Sacred Head, Now Wounded", soprano as engraved there (Hassler, 1601)',
    from: "c''",
    lily: `[[ a4 d c bes a g2 a4\\fermata e' f f e8 d e4 d2.\\fermata ]]x2
      f4 e8 d c4 d e f2 f4\\fermata c d c bes8 a bes4 a2.\\fermata
      f'4 e8 f g4 f e d2 e4\\fermata a, bes a g c a2.\\fermata`,
    tonic: 2, minor: true, whole: 3.2, span: 0.5, pickup: 0.25, colour: '#8e1b1b', style: 'chorale',
  },
  {
    id: 'lasst-uns-erfreuen',
    title: 'Lasst uns erfreuen',
    source: 'Wikipedia, "Lasst uns erfreuen", revised sequence (1625) as engraved there',
    from: "c'",
    lily: `c4 c8 d e c e f g2 c,4 c8 d e c e f g2 \\breathe c8 b a4 g c8 b a4 g\\fermata
      c c8 g g f e f g2 c4 c8 g g f e f g2 \\breathe f8 e d4 c f8 e d4 c \\breathe
      c'8 b a4 g c8 b a4 g f8 e d2. c2`,
    tonic: 0, minor: false, whole: 2.4, span: 0.75, pickup: 0.25, colour: '#c9a227', style: 'chorale',
  },
  {
    id: 'nun-bitten',
    title: 'Nun bitten wir',
    source: 'Wikipedia, "Nun bitten wir den Heiligen Geist", melody as engraved there (13th century)',
    from: "c'",
    lily: `f1 g2 g f1 d2 c d e f1 \\breathe a2 c d c a f d e f1 \\breathe
      a2 a a g a1 f2 f g g a1 f \\breathe g2 g a1 f d g f2 e d1 c \\breathe d4. d8 e2 f\\breve`,
    tonic: 5, minor: false, whole: 1.5, span: 1, colour: '#c0392b', style: 'chorale',
  },
  {
    id: 'lobe-den-herren',
    title: 'Lobe den Herren',
    source: 'Wikipedia, "Praise to the Lord, the Almighty", soprano as engraved there (Stralsund, 1665)',
    from: "c''",
    lily: `[[ g4 g d' b4. a8 g4 fis e d e fis g a2. g2.\\fermata ]]x2
      d'4 d d e2.\\fermata b4. c8 d4 d4. c8 b4 a2.\\fermata d,4 e fis g a b a2. g2.\\fermata`,
    tonic: 7, minor: false, whole: 2.2, span: 0.75, colour: '#2e7d4f', style: 'lullaby',
  },
  {
    id: 'nicaea',
    title: 'Nicaea',
    source: 'Wikipedia, "Holy, Holy, Holy! Lord God Almighty", soprano as engraved there (Dykes, 1861)',
    from: "c'",
    lily: `d2 d fis fis a1 a b1 b2 b a1 fis \\breathe a2. a4 a2 a d1 cis2 a e a b2. a4 a\\breve \\breathe
      d,2 d fis fis a1 a b2. b4 b2 b a1 a \\breathe d1 a2 a b1 fis g2 e e2. d4 d\\breve`,
    tonic: 2, minor: false, whole: 1.6, span: 1, colour: '#c9a227', style: 'chorale',
  },
  {
    id: 'ode-to-joy',
    title: 'Ode to Joy',
    source: 'Wikipedia, "Ode to Joy", Beethoven\'s theme (Symphony No. 9, 1824) as engraved there',
    from: "c'",
    lily: `b'4 b c d d c b a g g a b b4. a8 a2 \\breathe b4 b c d d c b a g g a b a4. g8 g2 \\breathe
      a4 a b g a b8 c b4 g a b8 c b4 a g a d, b'~ b b c d d c b a g g a b a4. g8 g2`,
    tonic: 7, minor: false, whole: 2.2, span: 0.5, colour: '#3d6fa8',
  },
  {
    id: 'auld-lang-syne',
    title: 'Auld Lang Syne',
    source: 'Wikipedia, "Auld Lang Syne", traditional Scots melody as engraved there',
    from: "c'",
    lily: `c4 f4. f8 f4 a4 g4. f8 g4 a4 f4. f8 a4 c4 d2. \\breathe d4 c4. a8 a4 f4 g4. f8 g4 a4 f4. d8 d4 c4 f2. \\breathe
      d'4 c4. a8 a4 f4 g4. f8 g4 d'4 c4. a8 a4 c4 d2. \\breathe d4 c4. a8 a4 f4 g4. f8 g4 a4 f4. d8 d4 c4 f2.`,
    tonic: 5, minor: false, whole: 2.6, span: 0.5, pickup: 0.25, colour: '#7a4b2a', style: 'air',
  },
  {
    id: 'wiegenlied',
    title: 'Wiegenlied',
    source: 'Wikipedia, "Wiegenlied (Brahms)", melody as engraved there (Brahms, 1868)',
    from: "g'",
    lily: `g8 g bes4. g8 g4 bes r g8 bes es4 d4. c8 c4 bes \\breathe f8 g aes4 f f8 g aes4 r f8 aes d c bes4 d es r \\breathe
      es,8 es es'2 c8 aes bes2 g8 es aes4 bes c bes2 \\breathe es,8 es es'2 c8 aes bes2 g8 es aes4 g f es2`,
    tonic: 3, minor: false, whole: 2.6, span: 0.75, pickup: 0.25, colour: '#8a7fb5', style: 'lullaby',
  },
  {
    id: 'skye-boat-song',
    title: 'Skye Boat Song',
    source: 'Wikipedia, "Skye Boat Song", melody as engraved there (Scottish air, 1884)',
    from: "c'",
    lily: `d8. e16 d8 g4 g16 g a8. b16 a8 d4. b8. a16 b8 e,4 e8 d4. r4. \\breathe
      d8. e16 d8 g4 g8 a8. b16 a8 d4. b8. a16 b8 e,4 e8 g2. \\breathe
      b8 g b b4. a8 e a a4. g8 e g g4 g8 e2. \\breathe b'8 g b b4. a8 e a a4. g8 e g g4 g8 e4. d4.`,
    tonic: 7, minor: false, whole: 3.0, span: 0.75, colour: '#4a7a8c', style: 'lullaby', beat: 0.375,
  },
  {
    id: 'korobeiniki',
    title: 'Korobeiniki',
    source: 'Wikipedia, "Korobeiniki", Russian folk melody as engraved there (1861)',
    from: "a'",
    lily: `e4. gis8 b4 gis8 e8 a4. c8 e4 d8 c8 b4. c8 d4 e4 c4 a4 a2 \\breathe
      [[ f'4. g8 a4 g8 f8 e4. f8 e4 d8 c8 b4. c8 d4 e4 c4 a4 a2 ]]x2`,
    tonic: 9, minor: true, whole: 2.0, span: 0.5, colour: '#b5462f', style: 'dance',
  },
  {
    id: 'bring-a-torch',
    title: 'Bring a Torch',
    source: 'Wikipedia, "Bring a Torch, Jeanette, Isabella", soprano as engraved there (Provençal, 17th century)',
    from: "c''",
    lily: `d4 g,8 g fis g a b c b4 a8 d4 g,8 g fis g a b a g4 r8 \\breathe
      d'4 d8 d c b b a g g4 fis8 e fis g d4 d8 c'4 c8 b4 a8 g4 r8 a4 r8 \\breathe
      b c b a4 d8 b4 a8 g4 r8 a4 r8 b c b a4 d8 g,4.~ g8 r4`,
    tonic: 7, minor: false, whole: 2.4, span: 0.375, colour: '#c47a2c', style: 'dance', beat: 0.125,
  },
  {
    id: 'in-dulci-jubilo',
    title: 'In dulci jubilo',
    source: 'Wikipedia, "In dulci jubilo", soprano of Bach\'s setting (BWV 368) as engraved there',
    from: "c'",
    lily: `f4 [[ f2 f4 a2 bes4 c2 d4 c2. ]]x2 \\breathe [[ c2 d4 c2 bes4 a4. bes8 a g f2 f4 g2 g4 a2 g4 f2 g4 a2. ]]x2 \\breathe
      d,2 d4 e2 e4 f8 e f g a bes c2. a2 a4 g2 g4 f2.~ f2`,
    tonic: 5, minor: false, whole: 2.3, span: 0.75, pickup: 0.25, colour: '#c9a227', style: 'chorale',
  },
  {
    id: 'new-britain',
    title: 'Amazing Grace',
    source: 'Wikipedia, "Amazing Grace", tune New Britain (1829) as engraved there',
    from: "c'",
    lily: `d4 g2 b8 g b2 a4 g2 e4 d2 d4 g2 b8 g b2 a4 d2 \\breathe b4 d4. b8 d b g2 d4 e4. g8 g e d2 d4 g2 b8 g b2 a4 g2.`,
    tonic: 7, minor: false, whole: 2.5, span: 0.75, pickup: 0.25, colour: '#5b6d8c', style: 'chorale',
  },
  {
    id: 'antioch',
    title: 'Joy to the World',
    source: 'Wikipedia, "Joy to the World", soprano as engraved there (Mason, 1839)',
    from: "c''",
    lily: `d4 cis8. b16 a4. g8 fis4 e d4. \\breathe a'8 b4. b8 cis4. cis8 d2~ d4. \\breathe
      [[ d8 d cis b a a8. g16 fis8 ]]x2 fis8 fis fis fis fis16 g a4. g16 fis e8 e e e16 fis g4. \\breathe
      fis16 e fis8 d'4 b8 a8. g16 fis8 g fis4 e d2`,
    tonic: 2, minor: false, whole: 2.2, span: 0.5, colour: '#c0392b', style: 'air',
  },
]
/* ---------- LilyPond, the small part of it these scores use ---------- */

const STEP: Record<string, number> = { c: 0, d: 1, e: 2, f: 3, g: 4, a: 5, b: 6 }
const SEMI = [0, 2, 4, 5, 7, 9, 11]
const LEN: Record<string, number> = { '1': 1, '2': 0.5, '4': 0.25, '8': 0.125, '16': 0.0625, '32': 0.03125, '\\breve': 2 }

/** absolute step (octave × 7 + letter) of a LilyPond pitch like c'' (c = the octave below middle C) */
function absStep(p: string) {
  const m = p.match(/^([a-g])([',]*)$/)!
  return 3 * 7 + STEP[m[1]] + [...m[2]].reduce((s, c) => s + (c === "'" ? 7 : -7), 0)
}

export function parseLily(src: string, from: string): Note[] {
  let ref = absStep(from)
  let len = 0.25, at = 0
  const out: Note[] = []
  const tokens = src.replace(/\[\[/g, ' [[ ').replace(/\]\]x(\d+)/g, ' ]]x$1 ').replace(/[()|[\]]/g, (c) => (c === '[' || c === ']' ? c : ' ')).split(/\s+/).filter(Boolean)
  const stack: { start: number; ref: number }[] = []
  for (const tok of tokens) {
    if (tok === '[[') { stack.push({ start: out.length, ref }); continue }
    const rep = tok.match(/^\]\]x(\d+)$/)
    if (rep) {
      const { start } = stack.pop()!, body = out.slice(start)
      for (let k = 1; k < Number(rep[1]); k++) for (const n of body) { out.push({ ...n, at }); at += n.dur }
      continue
    }
    if (tok === '\\breathe') { if (out.length) out[out.length - 1].breath = true; continue }
    const m = tok.match(/^([a-g]|r)((?:is|es|s)*)([',]*)(\\breve|\d+)?(\.*)(~?)(\\fermata)?$/)
    if (!m) throw new Error(`lily: cannot read "${tok}"`)
    const [, letter, acc, oct, d, dots, tie, ferm] = m
    if (d) len = LEN[d]
    let dur = len
    for (let k = 0, add = len / 2; k < dots.length; k++, add /= 2) dur += add
    let midi: number | null = null
    if (letter !== 'r') {
      // relative mode: the letter lands within a fourth of the last note, then ' and , move it by octaves
      let step = Math.floor(ref / 7) * 7 + STEP[letter]
      if (step - ref > 3) step -= 7
      if (ref - step > 3) step += 7
      step += [...oct].reduce((s, c) => s + (c === "'" ? 7 : -7), 0)
      ref = step
      const sharps = (acc.match(/is/g)?.length ?? 0) - (acc.replace(/is/g, '').match(/es|s/g)?.length ?? 0)
      midi = 12 * (Math.floor(step / 7) + 1) + SEMI[step % 7] + sharps
    }
    const prev = out[out.length - 1]
    if (prev?.hold && prev.midi === midi) { prev.dur += dur; prev.hold = !!tie; if (ferm) prev.breath = true; at += dur; continue }
    out.push({ midi, at, dur, hold: !!tie, breath: !!ferm })
    at += dur
  }
  return out
}

/* ---------- harmony: one chord per span, from the key's own triads ---------- */

export type Chord = { root: number; third: number; fifth: number; at: number }

export function harmonise(h: Hymn, notes: Note[]): Chord[] {
  const scale = h.scale ?? (h.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11])
  const triad = (deg: number) => [0, 2, 4].map((k) => (h.tonic + scale[(deg + k) % 7]) % 12)
  // i III iv v VI VII · I ii IV V vi; a modal tune uses every chord of its mode that isn't diminished
  const degrees = h.scale
    ? [0, 1, 2, 3, 4, 5, 6].filter((d) => { const [r, , f] = triad(d); return (f - r + 12) % 12 === 7 })
    : h.minor ? [0, 2, 3, 4, 5, 6] : [0, 1, 3, 4, 5]
  const end = notes.reduce((e, n) => Math.max(e, n.at + n.dur), 0)
  const starts: number[] = []
  for (let t = h.pickup ?? 0, first = true; t < end - 1e-6; t += first && h.pickup ? h.span : h.span, first = false) starts.push(t)
  if (h.pickup) starts.unshift(0)
  return starts.map((s, i) => {
    const e = starts[i + 1] ?? end
    const last = i === starts.length - 1
    const weight = (pcs: number[]) => notes.reduce((w, n) => {
      if (n.midi === null || n.at + n.dur <= s || n.at >= e) return w
      const overlap = Math.min(e, n.at + n.dur) - Math.max(s, n.at)
      const strong = Math.abs(n.at - s) < 1e-6 ? 1.5 : 1
      return w + (pcs.includes(n.midi % 12) ? overlap * strong : -overlap * 0.4)
    }, 0)
    let best = degrees[0], bestW = -Infinity
    for (const d of degrees) {
      const w = weight(triad(d)) + (d === 0 ? 0.06 : d === 4 || d === 3 ? 0.03 : 0) // lean on the home chords
      if (w > bestW) { bestW = w; best = d }
    }
    if (last) best = 0
    const [root, third, fifth] = triad(best)
    return { root, third, fifth, at: s }
  })
}

/* ---------- arrangement: slow, sparse, the tune always moving ---------- */

export type Event = { midi: number; t: number; vel: number; len: number; melody?: boolean }

/** time (seconds) at each score position, with breaths and a little rubato at phrase ends */
function clock(h: Hymn, notes: Note[]) {
  const marks: { at: number; t: number }[] = []
  let t = 0
  for (const n of notes) {
    marks.push({ at: n.at, t })
    t += n.dur * h.whole * (n.breath ? 1.25 : 1) + (n.breath ? 0.3 : 0)
  }
  marks.push({ at: notes.reduce((e, n) => Math.max(e, n.at + n.dur), 0), t })
  const at = (pos: number) => {
    let k = 0
    while (k < marks.length - 1 && marks[k + 1].at <= pos + 1e-9) k++
    const a = marks[k], b = marks[k + 1] ?? a
    return b.at === a.at ? a.t : a.t + ((pos - a.at) / (b.at - a.at)) * (b.t - a.t)
  }
  return { at, total: t }
}

/** nearest pitch with this pitch class at or above `floor` */
const up = (pc: number, floor: number) => floor + ((pc - floor) % 12 + 12) % 12

/**
 * One verse as timed events. `verse` picks the setting: 0 the tune with the barest chords,
 * 1 full rolled chords, 2 the tune an octave up over a wider bed.
 */
export function arrangeVerse(h: Hymn, verse: number, rand: () => number = Math.random): { events: Event[]; length: number } {
  const notes = parseLily(h.lily, h.from)
  const chords = harmonise(h, notes)
  const { at, total } = clock(h, notes)
  const parts = (SCORES as Record<string, Parts>)[h.id]
  if (parts) return fromParts(h, notes, parts, at, total, rand)
  const style = h.style ?? 'air'
  if (style !== 'air') return patterned(h, notes, chords, at, total, rand)
  const lift = verse % 3 === 2 ? 12 : 0
  const events: Event[] = []
  for (const n of notes) {
    if (n.midi === null) continue
    // as long as written, just touching the next note: the tune has to read clearly
    const len = Math.max(0.35, n.dur * h.whole * (n.breath ? 1.4 : 1) + 0.18)
    events.push({ midi: n.midi + lift, t: at(n.at) + (rand() - 0.5) * 0.02, vel: (lift ? 0.4 : 0.46) + rand() * 0.04, len, melody: true })
    if (n.breath && verse % 3 === 2 && rand() < 0.6) events.push({ midi: n.midi + 24 - 12, t: at(n.at) + 0.6, vel: 0.1, len: 3 }) // a quiet echo below
  }
  chords.forEach((c, i) => {
    const sparse = verse % 3 === 0
    const phraseStart = i === 0 || notes.some((n) => n.breath && Math.abs(n.at + n.dur - c.at) < 1e-6)
    if (sparse && !phraseStart && i % 2) return
    const t = at(c.at)
    const melodyHere = notes.find((n) => n.midi !== null && n.at <= c.at + 1e-6 && n.at + n.dur > c.at)?.midi ?? 64
    const bass = up(c.root, 36)
    const voices = sparse ? [bass, up(c.fifth, bass + 1)] : [bass, up(c.fifth, bass + 1), up(c.third, bass + 12), up(c.root, Math.min(melodyHere - 9, bass + 19))]
    if (!sparse && c.root === h.tonic && rand() < 0.5) voices.push(up((h.tonic + 2) % 12, 55)) // an added ninth, now and then
    // the chord lasts until the next one, softly under the tune
    const until = at(chords[i + 1]?.at ?? c.at + h.span) - t
    voices.filter((m) => m < melodyHere + lift - 2).forEach((m, k) => events.push({ midi: m, t: t + k * 0.05, vel: 0.2 - k * 0.025, len: Math.max(0.6, until + 0.3) }))
  })
  // a held home chord and a rest before the next verse
  const tail = total + 0.4
  ;[up(h.tonic, 36), up(h.tonic + 7, 43), up(h.minor ? h.tonic + 3 : h.tonic + 4, 52)].forEach((m, k) => events.push({ midi: m, t: tail + k * 0.08, vel: 0.2 - k * 0.03, len: 3.5 }))
  return { events: events.sort((a, b) => a.t - b.t), length: tail + 2.6 }
}

/** chorale, lullaby and dance: the tune as written over an accompaniment that moves the way the song does */
function patterned(h: Hymn, notes: Note[], chords: Chord[], at: (w: number) => number, total: number, rand: () => number) {
  const style = h.style!, beat = h.beat ?? 0.25
  const events: Event[] = []
  const detached = style === 'dance' ? 0.7 : 1
  for (const n of notes) {
    if (n.midi === null) continue
    const len = Math.max(0.25, n.dur * h.whole * detached * (n.breath ? 1.3 : 1) + (style === 'dance' ? 0.04 : 0.15))
    events.push({ midi: n.midi, t: at(n.at) + (rand() - 0.5) * 0.015, vel: 0.46 + rand() * 0.04, len, melody: true })
  }
  chords.forEach((c, i) => {
    const t0 = at(c.at), end = chords[i + 1]?.at ?? c.at + h.span
    const melodyHere = notes.find((n) => n.midi !== null && n.at <= c.at + 1e-6 && n.at + n.dur > c.at)?.midi ?? 64
    const bass = up(c.root, 36), ceil = melodyHere - 2
    const upper = [up(c.fifth, bass + 1), up(c.third, bass + 12), up(c.root, bass + 19)].filter((m) => m < ceil)
    if (style === 'chorale') {
      // all together, held to the next change: a quiet choir under the tune
      ;[bass, ...upper].forEach((m, k) => events.push({ midi: m, t: t0, vel: 0.2 - k * 0.02, len: at(end) - t0 + 0.25 }))
      return
    }
    // the beats inside this chord
    const beats: number[] = []
    for (let b = c.at; b < end - 1e-6; b += beat) beats.push(b)
    beats.forEach((b, k) => {
      const t = at(b)
      if (k === 0) { events.push({ midi: bass, t, vel: 0.24, len: style === 'dance' ? beat * h.whole * 0.9 : at(end) - t + 0.4 }); return }
      if (style === 'lullaby') {
        // rocking: one chord note a beat, up and back
        const m = upper[(k - 1) % Math.max(1, upper.length)]
        if (m !== undefined) events.push({ midi: m, t, vel: 0.15, len: at(end) - t + 0.3 })
      } else {
        // dance: a light, short chord on the off-beats
        upper.slice(0, 2).forEach((m, j) => events.push({ midi: m, t: t + j * 0.01, vel: 0.13, len: beat * h.whole * 0.55 }))
      }
    })
  })
  const tail = total + 0.4
  ;[up(h.tonic, 36), up(h.tonic + 7, 43), up(h.minor ? h.tonic + 3 : h.tonic + 4, 52)].forEach((m, k) => events.push({ midi: m, t: tail + k * (style === 'chorale' ? 0 : 0.08), vel: 0.2 - k * 0.03, len: 3 }))
  return { events: events.sort((a, b) => a.t - b.t), length: tail + 2.4 }
}

/**
 * A score with its own parts: the tune on top, and under it the alto, tenor and bass as written, on the same
 * clock (breaths and all), moved to the tune's key and starting beat. Real harmony, no chords guessed.
 */
function fromParts(h: Hymn, notes: Note[], parts: Parts, at: (w: number) => number, total: number, rand: () => number) {
  const events: Event[] = []
  const first = notes.find((n) => n.midi !== null)!
  const offset = parts.from[0] - first.at, shift = parts.from[2] - first.midi!
  const detached = h.style === 'dance' ? 0.75 : 1
  for (const n of notes) {
    if (n.midi === null) continue
    const len = Math.max(0.25, n.dur * h.whole * detached * (n.breath ? 1.3 : 1) + 0.12)
    events.push({ midi: n.midi, t: at(n.at) + (rand() - 0.5) * 0.015, vel: 0.46 + rand() * 0.04, len, melody: true })
  }
  for (const [a, d, p] of parts.notes) {
    const pos = a - offset
    if (pos < -1e-6 || pos > total) continue
    const t = at(pos), len = (at(pos + d) - t) * detached
    events.push({ midi: p - shift, t: t + (rand() - 0.5) * 0.012, vel: p - shift < 52 ? 0.19 : 0.15, len: Math.max(0.2, len + 0.08) })
  }
  const tail = total + 0.4
  ;[up(h.tonic, 36), up(h.tonic + 7, 43), up(h.minor ? h.tonic + 3 : h.tonic + 4, 52)].forEach((m) => events.push({ midi: m, t: tail, vel: 0.17, len: 3 }))
  return { events: events.sort((x, y) => x.t - y.t), length: tail + 2.4 }
}
