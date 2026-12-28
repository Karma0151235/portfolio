/**
 * What is heard besides the music. A sound is only ever put to something seen: a press, a key, a cut, a move of the
 * camera, the two balls meeting. The tuned ones are in C, the music's key.
 */
import { BEAT, END_AT, SHOTS } from './edit'
import { shotStarts, type Mark } from './timeline'

/** brings the whole mix to about -14 LUFS, with its peaks clear of clipping */
export const MASTER = 0.76

export type Cue = { file: string; at: number; volume: number }
type Filmed = Record<string, { marks: Mark[] }>

export function soundtrack(filmed: Filmed): Cue[] {
  const starts = shotStarts(SHOTS, BEAT)
  const at = (id: string) => starts[SHOTS.findIndex((s) => s.id === id)]
  const cues: Cue[] = []
  const put = (file: string, f: number, volume: number) => cues.push({ file, at: Math.max(0, Math.round(f)), volume })

  SHOTS.forEach((s, i) => {
    const t = starts[i]
    if (s.figure) {
      put('paper', t, 0.4)
      // a soft low note under each cut: C and G by turns, fuller once the music opens up
      put(i % 2 ? 'low-g' : 'low-c', t, t >= at('aegis') ? 0.4 : 0.34)
      if (typeof s.copy?.stat?.value === 'number') put('count', t + (s.copy.title ? 14 : 4), 0.65)
    }
    let key = 0
    for (const m of filmed[s.id]?.marks ?? []) {
      if (m.kind === 'click') put('click', t + m.f, 0.95)
      if (m.kind === 'key') put(`key-${(key++ * 2) % 3 + 1}`, t + m.f, 0.75)
      if (m.kind === 'dive') put('dive', t + m.f, 0.5)
      if (m.kind === 'answer') put('chime', t + m.f + 6, 0.3)
      if (m.kind === 'strike') { put('strike', t + m.f, 1); put('ink', t + m.f + 22, 0.6) }
    }
  })
  put('dive', at('home') - 8, 0.4)
  put('riser', at('aegis') - 120, 0.7) // two seconds, up to where the music opens
  put('bell', at('night') + END_AT + 14, 0.55)
  return cues.sort((a, b) => a.at - b.at)
}
