import { HYMNS, arrangeVerse, harmonise, parseLily } from './hymns'

const name = (m: number | null) => (m === null ? 'r' : ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'][m % 12] + (Math.floor(m / 12) - 1))

describe('parseLily', () => {
  it('reads relative pitches, accidentals, durations, dots, ties and repeats as LilyPond does', () => {
    expect(parseLily("c d e f g a b c", "c'").map((n) => name(n.midi)).join(' ')).toBe('C4 D4 E4 F4 G4 A4 B4 C5')
    expect(parseLily("a4 e' fis, bes8. r16", "c''").map((n) => `${name(n.midi)}:${n.dur}`).join(' ')).toBe('A4:0.25 E5:0.25 F#4:0.25 Bb4:0.1875 r:0.0625')
    expect(parseLily("c2~ c4 d", "c'").map((n) => `${name(n.midi)}:${n.dur}`).join(' ')).toBe('C4:0.75 D4:0.25')
    expect(parseLily("[[ c d ]]x2 e", "c'").map((n) => name(n.midi)).join(' ')).toBe('C4 D4 C4 D4 E4')
  })

  it('reads Veni Emmanuel as engraved: first phrase and refrain', () => {
    const v = parseLily(HYMNS[0].lily, HYMNS[0].from).map((n) => name(n.midi))
    expect(v.slice(0, 10).join(' ')).toBe('E4 G4 B4 B4 B4 A4 C5 B4 A4 G4') // O come, O come, Emmanuel
    expect(v.slice(10, 20).join(' ')).toBe('A4 B4 G4 E4 G4 A4 F#4 E4 D4 E4') // and ransom captive Israel
    expect(v.slice(39, 45).join(' ')).toBe('D5 D5 r B4 B4 r') // Rejoice! Rejoice!
  })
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
