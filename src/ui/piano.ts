'use client'
import { audio, output } from './sound'

/**
 * Background piano, composed live in the manner of calm game-ambient piano: slow, spacious, wide rolled
 * chords, and a short phrase that returns with small changes before giving way to a new one. A warm,
 * slightly detuned voice with a slow tape wobble and a breath of hiss. Original material, generated as
 * it plays: nothing recorded, nothing quoted, nothing to license; it shares the click notes' key.
 */

export type NoteEvent = { midi: number; at: number; vel: number; len: number; melody?: boolean }
export type Phrase = { steps: number[]; slots: number[] }
export type ComposerState = { phrase: Phrase | null; plays: number }

/** seconds per bar: slow and spacious */
export const BAR = 8
/** Fmaj9 · Em7 · Dm9 · Cmaj9, spread wide, low to high */
export const CHORDS = [[41, 48, 57, 64, 67], [40, 47, 55, 62], [38, 45, 53, 60, 64], [36, 43, 52, 59, 62]]
/** C major pentatonic, C4 to E6: the scale the click notes use */
export const MELODY = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 88]
/** gap between the notes of a rolled chord */
const ROLL = 0.24

function newPhrase(rand: () => number): Phrase {
  const n = 3 + Math.floor(rand() * 2)
  const slots = new Set<number>()
  while (slots.size < n) slots.add(Math.floor(rand() * 7))
  let i = 4 + Math.floor(rand() * 4)
  const steps = [...slots].map(() => (i = Math.max(0, Math.min(MELODY.length - 1, i + Math.round(rand() * 4 - 2)))))
  return { steps, slots: [...slots].sort((a, b) => a - b) }
}

/** One bar, offsets in seconds from its start. A phrase plays a few times, varied, then a new one takes over. */
export function composeBar(bar: number, state: ComposerState, rand: () => number = Math.random): NoteEvent[] {
  const ch = CHORDS[bar % CHORDS.length]
  const out: NoteEvent[] = ch.map((midi, k) => ({ midi, at: k * ROLL, vel: 0.42 - k * 0.05, len: BAR * 1.4 }))
  if (bar % CHORDS.length === 0 && (!state.phrase || state.plays >= 2 + Math.floor(rand() * 2))) { state.phrase = newPhrase(rand); state.plays = 0 }
  const p = state.phrase!
  // space: the phrase rests some bars, but never the bar it is introduced
  if (state.plays > 0 && rand() < 0.35) return out
  state.plays++
  p.slots.forEach((slot, k) => {
    let step = p.steps[k]
    if (k === p.steps.length - 1 && rand() < 0.4) step = Math.max(0, Math.min(MELODY.length - 1, step + (rand() < 0.5 ? -1 : 1)))
    out.push({ midi: MELODY[step], at: (slot * BAR) / 8 + rand() * 0.06, vel: 0.22 + rand() * 0.1, len: 5.5, melody: true })
  })
  return out
}

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)

/** a warm, slightly out-of-tune piano: paired detuned partials, upper ones dying first, all riding the tape wobble */
function strike(ac: AudioContext, dest: AudioNode, wow: AudioNode, n: NoteEvent, t0: number) {
  const t = t0 + n.at, f = hz(n.midi)
  ;[[1, 1, 1], [2, 0.28, 0.55], [3, 0.08, 0.3], [4, 0.03, 0.18]].forEach(([r, a, life]) => {
    const g = ac.createGain(), end = t + n.len * life
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(a * n.vel * 0.5, t + 0.018)
    g.gain.exponentialRampToValueAtTime(0.0001, end)
    g.connect(dest)
    let ringing = 2
    for (const cents of [-3.5, 3.5]) {
      const o = ac.createOscillator()
      o.type = 'sine'; o.frequency.value = f * r; o.detune.value = cents + (r - 1) * 2
      wow.connect(o.detune)
      o.connect(g); o.start(t); o.stop(end + 0.1)
      // let finished notes go: the shared wobble would otherwise hold every note ever played
      o.onended = () => { wow.disconnect(o.detune); if (--ringing === 0) g.disconnect() }
    }
  })
}

function noise(ac: AudioContext, seconds: number, decay = 0) {
  const len = Math.floor(ac.sampleRate * seconds), buf = ac.createBuffer(2, len, ac.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (decay ? Math.pow(1 - i / len, decay) : 1)
  }
  return buf
}

const LEVEL = 0.24
/** how far ahead the scheduler books notes, seconds */
const LOOKAHEAD = 1.5
let bus: GainNode | null = null
let parts: AudioScheduledSourceNode[] = []
let timer: ReturnType<typeof setInterval> | undefined
let nextBar = 0, bar = 0
const state: ComposerState = { phrase: null, plays: 0 }

export const piano = {
  playing: () => !!timer,
  start() {
    if (timer || typeof AudioContext === 'undefined') return
    const ac = audio(), now = ac.currentTime
    const g = ac.createGain(), warm = ac.createBiquadFilter(), verb = ac.createConvolver(), wet = ac.createGain()
    warm.type = 'lowpass'; warm.frequency.value = 1700; warm.Q.value = 0.4
    verb.buffer = noise(ac, 6, 2.2); wet.gain.value = 0.85
    const dest = output(ac)
    g.connect(warm); warm.connect(dest); warm.connect(verb).connect(wet).connect(dest)
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(LEVEL, now + 5)
    // tape wobble: a slow, shallow pitch drift shared by every note
    const lfo = ac.createOscillator(), depth = ac.createGain()
    lfo.frequency.value = 0.27; depth.gain.value = 5; lfo.connect(depth); lfo.start(now)
    // a breath of hiss
    const hiss = ac.createBufferSource(), hp = ac.createBiquadFilter(), hg = ac.createGain()
    hiss.buffer = noise(ac, 2); hiss.loop = true; hp.type = 'bandpass'; hp.frequency.value = 5000; hp.Q.value = 0.3; hg.gain.value = 0.03
    hiss.connect(hp).connect(hg).connect(g); hiss.start(now)
    parts = [lfo, hiss]
    bus = g
    nextBar = now + 0.4
    const tick = () => {
      // after a stall (a busy main thread, a throttled timer) pick up from now: missed bars are skipped, never crammed in late
      if (nextBar < ac.currentTime) nextBar = ac.currentTime + 0.1
      while (nextBar < ac.currentTime + LOOKAHEAD) { composeBar(bar, state).forEach((n) => strike(ac, g, depth, n, nextBar)); nextBar += BAR; bar++ }
    }
    tick(); timer = setInterval(tick, 250)
  },
  stop() {
    if (!timer) return
    clearInterval(timer); timer = undefined
    const g = bus!, ac = audio(), t = ac.currentTime, stopping = parts
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 1.5)
    setTimeout(() => { stopping.forEach((p) => p.stop()); g.disconnect() }, 1800)
    bus = null; parts = []
  },
}
