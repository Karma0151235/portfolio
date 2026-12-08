/**
 * Hymn tunes for the background piano. Each melody is kept as the LilyPond text of a published score
 * (relative mode, as engraved), so it can be checked note for note against its source; a small parser
 * reads it, a harmoniser chooses one chord per span from the key's own triads, and the arranger sets each
 * verse slowly and sparsely: rolled open chords, the tune in the middle of the keyboard, room to breathe.
 * Tunes only, no texts; all long out of copyright.
 */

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
  /** seconds per whole note: slow, for this style */
  whole: number
  /** span of one chord, in whole notes, and how far into the tune the first full span starts */
  span: number
  pickup?: number
  colour: string
}

export const HYMNS: Hymn[] = [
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
    tonic: 4, minor: true, whole: 2.4, span: 1, colour: '#5b3a8c',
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
  const scale = h.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]
  const degrees = h.minor ? [0, 2, 3, 4, 5, 6] : [0, 1, 3, 4, 5] // i III iv v VI VII · I ii IV V vi
  const triad = (deg: number) => [0, 2, 4].map((k) => (h.tonic + scale[(deg + k) % 7]) % 12)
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
    t += n.dur * h.whole * (n.breath ? 1.35 : 1) + (n.breath ? 0.9 : 0)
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
  const lift = verse % 3 === 2 ? 12 : 0
  const events: Event[] = []
  for (const n of notes) {
    if (n.midi === null) continue
    const len = Math.max(2.2, n.dur * h.whole * 1.8)
    events.push({ midi: n.midi + lift, t: at(n.at) + (rand() - 0.5) * 0.04, vel: (lift ? 0.24 : 0.3) + rand() * 0.06, len, melody: true })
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
    voices.filter((m) => m < melodyHere + lift - 2).forEach((m, k) => events.push({ midi: m, t: t + k * 0.13, vel: 0.36 - k * 0.05, len: 7 }))
  })
  // a held home chord and a rest before the next verse
  const tail = total + 0.4
  ;[up(h.tonic, 36), up(h.tonic + 7, 43), up(h.minor ? h.tonic + 3 : h.tonic + 4, 52)].forEach((m, k) => events.push({ midi: m, t: tail + k * 0.2, vel: 0.26 - k * 0.04, len: 8 }))
  return { events: events.sort((a, b) => a.t - b.t), length: tail + 5.5 }
}
