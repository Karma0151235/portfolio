'use client'
import { audio } from './sound'

/**
 * Background piano, composed live: a slow four-chord loop in C major with a sparse pentatonic melody wandering
 * over it, so it never repeats exactly, shares a key with the interaction notes, and has no recording to license.
 */

export type NoteEvent = { midi: number; at: number; vel: number; len: number }

/** seconds per bar: slow, about 75 bpm in 2 */
export const BAR = 6.4
/** Cmaj7 · Am7 · Fmaj7 · G6, voiced low and open */
export const CHORDS = [[48, 55, 64, 71], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 64]]
/** C major pentatonic, C4 to G5: the same scale the click notes use */
export const MELODY = [60, 62, 64, 67, 69, 72, 74, 76, 79]

/** One bar of notes, offsets in seconds from the bar's start. `walk` carries the melody between bars. */
export function composeBar(bar: number, walk: { i: number }, rand: () => number = Math.random): NoteEvent[] {
  const ch = CHORDS[bar % CHORDS.length]
  const out: NoteEvent[] = [
    { midi: ch[0], at: 0, vel: 0.5, len: BAR * 1.3 },
    { midi: ch[1], at: 0.09, vel: 0.34, len: BAR * 1.1 },
    { midi: ch[2], at: BAR / 2, vel: 0.24, len: BAR * 0.9 },
  ]
  if (rand() < 0.5) out.push({ midi: ch[3], at: BAR / 2 + 0.12, vel: 0.18, len: BAR * 0.8 })
  // melody: rests now and then, otherwise one to three notes on eighth-note slots
  const count = rand() < 0.2 ? 0 : 1 + Math.floor(rand() * 3)
  const slots = new Set<number>()
  while (slots.size < count) slots.add(Math.floor(rand() * 8))
  for (const s of [...slots].sort((a, b) => a - b)) {
    walk.i = Math.max(0, Math.min(MELODY.length - 1, walk.i + Math.round(rand() * 4 - 2)))
    out.push({ midi: MELODY[walk.i], at: (s * BAR) / 8, vel: 0.26 + rand() * 0.14, len: 3.6 })
  }
  return out
}

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)

/** a soft felt-piano voice: a few partials, the upper ones dying first */
function strike(ac: AudioContext, dest: AudioNode, n: NoteEvent, t0: number) {
  const t = t0 + n.at, f = hz(n.midi)
  ;[[1, 1, 1], [2, 0.32, 0.6], [3, 0.1, 0.35], [4, 0.04, 0.2]].forEach(([r, a, life]) => {
    const o = ac.createOscillator(), g = ac.createGain()
    o.type = 'sine'; o.frequency.value = f * r; o.detune.value = (r - 1) * 1.5
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(a * n.vel, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + n.len * life)
    o.connect(g).connect(dest); o.start(t); o.stop(t + n.len * life + 0.1)
  })
}

function hall(ac: AudioContext, seconds: number) {
  const len = Math.floor(ac.sampleRate * seconds), buf = ac.createBuffer(2, len, ac.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5)
  }
  return buf
}

const LEVEL = 0.07
let bus: GainNode | null = null
let timer: ReturnType<typeof setInterval> | undefined
let nextBar = 0, bar = 0
const walk = { i: 4 }

export const piano = {
  playing: () => !!timer,
  start() {
    if (timer || typeof AudioContext === 'undefined') return
    const ac = audio()
    const g = ac.createGain(), tone = ac.createBiquadFilter(), verb = ac.createConvolver(), wet = ac.createGain()
    tone.type = 'lowpass'; tone.frequency.value = 2400
    verb.buffer = hall(ac, 4.5); wet.gain.value = 0.55
    g.connect(tone); tone.connect(ac.destination); tone.connect(verb).connect(wet).connect(ac.destination)
    g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(LEVEL, ac.currentTime + 4)
    bus = g
    nextBar = ac.currentTime + 0.3
    const tick = () => { while (nextBar < ac.currentTime + 1.5) { composeBar(bar, walk).forEach((n) => strike(ac, g, n, nextBar)); nextBar += BAR; bar++ } }
    tick(); timer = setInterval(tick, 250)
  },
  stop() {
    if (!timer) return
    clearInterval(timer); timer = undefined
    const g = bus!, ac = audio(), t = ac.currentTime
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 1.2)
    setTimeout(() => g.disconnect(), 1500)
    bus = null
  },
}
