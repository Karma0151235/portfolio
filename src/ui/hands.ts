'use client'
import { play, type InstrumentId, type Voice } from './instruments'
import { audio, output, unlockAudio } from './sound'

/**
 * The visitor's own playing in the Music Room. Pressing a key is a clear wish to hear it, so this plays
 * whether or not the site's background sound is on, through its own small room (not under the record's lid).
 */
let bus: AudioNode | null = null
function room(ac: AudioContext) {
  if (bus) return bus
  const g = ac.createGain(), verb = ac.createConvolver(), wet = ac.createGain()
  const len = Math.floor(ac.sampleRate * 2.2), buf = ac.createBuffer(2, len, ac.sampleRate)
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4) }
  verb.buffer = buf; wet.gain.value = 0.28; g.gain.value = 0.42
  g.connect(output(ac)); g.connect(verb).connect(wet).connect(output(ac))
  return (bus = g)
}

const held = new Map<number, Voice>()
const HANDS_KEY = 'pf.hands'
const IDS: InstrumentId[] = ['piano', 'harp', 'organ', 'choir']
const pickListeners = new Set<() => void>()
export const hands = {
  /** the instrument in the visitor's hands, remembered between visits */
  instrument(): InstrumentId {
    try { const v = localStorage.getItem(HANDS_KEY) as InstrumentId; return IDS.includes(v) ? v : 'piano' } catch { return 'piano' }
  },
  pick(id: InstrumentId) {
    try { localStorage.setItem(HANDS_KEY, id) } catch {}
    pickListeners.forEach((l) => l())
  },
  onPick(l: () => void) { pickListeners.add(l); return () => { pickListeners.delete(l) } },
  /** press a key: the note sounds until `up` */
  down(id: InstrumentId, midi: number, vel = 0.55) {
    if (typeof AudioContext === 'undefined' || held.has(midi)) return
    unlockAudio()
    const ac = audio()
    held.set(midi, play(id, ac, room(ac), { midi, vel, t: ac.currentTime + 0.005, len: 0 }, true))
  },
  up(midi: number) {
    const v = held.get(midi)
    if (!v) return
    held.delete(midi)
    v.release(audio().currentTime)
  },
  /** let every key go (the window lost focus, the page is leaving) */
  all() { for (const m of [...held.keys()]) hands.up(m) },
  holding: () => held.size,
}
