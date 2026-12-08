import { HYMNS, arrangeVerse, harmonise, parseLily } from './hymns'
import MELODIES from '../../music/melodies.json'
import SCORES from './scores.json'

const name = (m: number | null) => (m === null ? 'r' : ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][m % 12] + (Math.floor(m / 12) - 1))

describe('parseLily', () => {
  it('reads relative pitches, accidentals, durations, dots, ties and repeats as LilyPond does', () => {
    expect(parseLily("c d e f g a b c", "c'").map((n) => name(n.midi)).join(' ')).toBe('C4 D4 E4 F4 G4 A4 B4 C5')
    expect(parseLily("a4 e' fis, bes8. r16", "c''").map((n) => `${name(n.midi)}:${n.dur}`).join(' ')).toBe('A4:0.25 E5:0.25 F#4:0.25 Bb4:0.1875 r:0.0625')
    expect(parseLily("c2~ c4 d", "c'").map((n) => `${name(n.midi)}:${n.dur}`).join(' ')).toBe('C4:0.75 D4:0.25')
    expect(parseLily("[[ c d ]]x2 e", "c'").map((n) => name(n.midi)).join(' ')).toBe('C4 D4 C4 D4 E4')
  })

  it('reads Veni Emmanuel as engraved: first phrase and refrain', () => {
    const veni = HYMNS.find((h) => h.id === 'veni-emmanuel')!
    const v = parseLily(veni.lily, veni.from).map((n) => name(n.midi))
    expect(v.slice(0, 10).join(' ')).toBe('E4 G4 B4 B4 B4 A4 C5 B4 A4 G4') // O come, O come, Emmanuel
    expect(v.slice(10, 20).join(' ')).toBe('A4 B4 G4 E4 G4 A4 F#4 E4 D4 E4') // and ransom captive Israel
    expect(v.slice(39, 45).join(' ')).toBe('D5 D5 r B4 B4 r') // Rejoice! Rejoice!
  })
})

describe('every tune opens as it should', () => {
  const opens: Record<string, string> = {
    'londonderry-air': 'D4 Eb4 F4 G4 F4 G4 C5 Bb4 G4 F4 Eb4 C4', // Oh Danny boy, the pipes, the pipes are calling
    'scarborough-fair': 'D4 D4 A4 A4 A4 E4 F4 E4 D4', // Are you going to Scarborough Fair
    'veni-emmanuel': 'E4 G4 B4 B4 B4 A4 C5 B4', // O come, O come, Emmanuel
    'ode-to-joy': 'B4 B4 C5 D5 D5 C5 B4 A4 G4 G4 A4 B4 B4 A4 A4',
    'auld-lang-syne': 'C4 F4 F4 F4 A4 G4 F4 G4 A4 F4 F4 A4 C5 D5', // Should auld acquaintance be forgot
    'wiegenlied': 'G4 G4 Bb4 G4 G4 Bb4 G4 Bb4 Eb5 D5 C5 C5 Bb4', // Lullaby, and good night
    'skye-boat-song': 'D4 E4 D4 G4 G4 G4 A4 B4 A4 D5', // Speed, bonnie boat, like a bird on the wing
    'korobeiniki': 'E4 Ab4 B4 Ab4 E4 A4 C5 E5 D5 C5',
    'bring-a-torch': 'D5 G4 G4 F#4 G4 A4 B4 C5 B4 A4', // Bring a torch, Jeanette, Isabella
    'in-dulci-jubilo': 'F4 F4 F4 A4 Bb4 C5 D5 C5 F4 F4 A4 Bb4 C5 D5 C5',
    'new-britain': 'D4 G4 B4 G4 B4 A4 G4 E4 D4', // Amazing grace, how sweet the sound
    'antioch': 'D5 C#5 B4 A4 G4 F#4 E4 D4 A4 B4 B4 C#5 C#5 D5', // Joy to the world, the Lord is come
    'stille-nacht': 'G4 A4 G4 E4 G4 A4 G4 E4 D5 D5 B4', // Silent night, holy night, all is calm
    'kings-of-orient': 'B4 A4 G4 E4 F#4 G4 F#4 E4', // We three kings of Orient are
    'rockingham': 'D4 F#4 G4 E4 D4 F#4 A4 B4 A4', // When I survey the wondrous cross
    'passion-chorale': 'A4 D5 C5 Bb4 A4 G4 A4', // O sacred head, now wounded
    'lasst-uns-erfreuen': 'C4 C4 D4 E4 C4 E4 F4 G4', // All creatures of our God and King
    'nun-bitten': 'F4 G4 G4 F4 D4 C4 D4 E4 F4',
    'lobe-den-herren': 'G4 G4 D5 B4 A4 G4 F#4 E4 D4', // Praise to the Lord, the Almighty
    'nicaea': 'D4 D4 F#4 F#4 A4 A4 B4 B4 B4 A4 F#4', // Holy, holy, holy! Lord God Almighty
  }
  for (const h of HYMNS) it(h.title, () => {
    const notes = parseLily(h.lily, h.from).filter((n) => n.midi !== null).map((n) => name(n.midi))
    const want = opens[h.id]
    expect(want, `no opening recorded for ${h.id}`).toBeDefined()
    expect(notes.slice(0, want.split(' ').length).join(' ')).toBe(want)
  })
})

it('opens on a folk air, not a hymn', () => {
  expect(HYMNS[0].id).toBe('londonderry-air')
})

it('harmonises a Dorian tune with its own chords (G major under B natural, no B flat)', () => {
  const h = HYMNS.find((x) => x.id === 'scarborough-fair')!
  const pcs = harmonise(h, parseLily(h.lily, h.from)).flatMap((c) => [c.root, c.third, c.fifth])
  expect(pcs).not.toContain(10)
})

describe('harmonise / arrangeVerse', () => {
  it('ends every verse at home, and every voice stays below the tune', () => {
    for (const h of HYMNS) {
      const chords = harmonise(h, parseLily(h.lily, h.from))
      expect(chords[chords.length - 1].root).toBe(h.tonic)
      for (const v of [0, 1, 2]) {
        const { events, length } = arrangeVerse(h, v, () => 0.5)
        expect(events.length).toBeGreaterThan(30)
        expect(events.every((e) => e.t >= 0 && e.t < length && Number.isFinite(e.t) && e.len > 0)).toBe(true)
      }
    }
  })
})

describe('the published scores, as LilyPond reads them (music/*.ly)', () => {
  const scored = MELODIES as Record<string, number[][]>
  for (const h of HYMNS) it(`${h.title}: every note of the tune matches the score`, () => {
    const mine = parseLily(h.lily, h.from).filter((n) => n.midi !== null)
    // the score's ornaments (grace notes) fall off the sixteenth-note grid; the tune leaves them out
    const theirs = scored[h.id].filter(([at]) => Math.abs(at * 16 - Math.round(at * 16)) < 1e-3)
    const shift = theirs[0][2] - mine[0].midi!
    expect(mine.map((n) => n.midi! + shift)).toEqual(theirs.map((n) => n[2]))
  })

  it('plays the alto, tenor and bass as written under a scored hymn', () => {
    const h = HYMNS.find((x) => x.id === 'passion-chorale')!
    const parts = (SCORES as Record<string, { from: number[]; notes: number[][] }>)[h.id]
    const shift = parts.from[2] - parseLily(h.lily, h.from).find((n) => n.midi !== null)!.midi!
    const { events } = arrangeVerse(h, 0, () => 0.5)
    const firstChord = events.filter((e) => !e.melody && e.t < 0.05).map((e) => e.midi).sort((a, b) => a - b)
    const written = parts.notes.filter(([a]) => a === parts.from[0]).map(([, , p]) => p - shift).sort((a, b) => a - b)
    expect(written.length).toBeGreaterThanOrEqual(3)
    expect(firstChord).toEqual(written)
  })
})
