'use client'
import { HYMNS, arrangeVerse, type Hymn } from './hymns'
import { play, type InstrumentId, type Voice } from './instruments'
import { audio, existingAudio, musicOut } from './sound'

const ctxNow = () => existingAudio()?.currentTime ?? null

/**
 * Background piano: the hymns in HYMNS, set slow and sparse in a calm game-ambient manner (see hymns.ts),
 * one after another, a few verses each, for as long as sound is on. A warm, slightly detuned voice with a
 * slow tape wobble and a breath of hiss.
 */

/** one note to strike, `at` seconds after its verse begins */
export type NoteEvent = { midi: number; at: number; vel: number; len: number; melody?: boolean }
/** verses each hymn plays before the next one takes over */
export const VERSES = 3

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
/** the record on the platter, and how many of its verses have been booked */
const RECORD_KEY = 'pf.record'
/** the record left on the platter last visit, or the first (a folk air) */
const saved = () => { try { return Math.max(0, HYMNS.findIndex((h) => h.id === localStorage.getItem(RECORD_KEY))) } catch { return 0 } }
let track = typeof window === 'undefined' ? 0 : saved(), played = 0
let nowPlaying: Hymn = HYMNS[track]
/** which instrument plays the record (chosen in the Song School), remembered between visits; a stored choir falls back to piano */
const BAND_KEY = 'pf.band'
const BANDS: InstrumentId[] = ['piano', 'harp', 'organ']
let band: InstrumentId = typeof window === 'undefined' ? 'piano' : (() => { try { const b = localStorage.getItem(BAND_KEY) as InstrumentId; return BANDS.includes(b) ? b : 'piano' } catch { return 'piano' } })()
const bandListeners = new Set<() => void>()
/** the booked-but-unplayed events of the verse in hand, absolute times */
let queue: (NoteEvent & { t: number })[] = []
let verseEnd = 0
const noteListeners = new Set<(melody: boolean) => void>()
/** notes already handed to the audio clock (up to LOOKAHEAD ahead), so a record change can take them back */
let booked: { t: number; end: number; midi: number; vel: number; len: number; v: Voice; cue: ReturnType<typeof setTimeout> }[] = []
/** what booked notes are played through, so an instrument change can re-book them */
let booking: { ac: AudioContext; g: GainNode; depth: AudioNode } | null = null
const hymnListeners = new Set<(h: Hymn) => void>()

export const piano = {
  playing: () => !!timer,
  /** the hymn now playing (or next to play) */
  hymn: () => nowPlaying,
  /** put a record on: it starts at once (what was ringing dies away under it) and stays on, remembered between visits */
  select(id: string) {
    const i = HYMNS.findIndex((h) => h.id === id)
    if (i < 0) return
    try { localStorage.setItem(RECORD_KEY, id) } catch {}
    track = i; played = 0; queue = []
    nowPlaying = HYMNS[i]
    const now = ctxNow()
    if (now !== null) {
      // the old record stops cleanly: notes booked but not yet sounded are taken back, ringing ones are damped
      for (const b of booked) { clearTimeout(b.cue); b.v.release(b.t > now ? now : now + 0.04) }
      booked = []
      verseEnd = now + 0.35
    }
    hymnListeners.forEach((l) => l(nowPlaying))
  },
  /** the instrument the record plays on */
  band: () => band,
  /** hand the record to another instrument: the old one is damped, and the notes booked ahead move to the new one, so the two never play over each other */
  setBand(id: InstrumentId) {
    if (id === band) return
    band = id
    const now = ctxNow()
    if (booking && now !== null) {
      const { ac, g, depth } = booking
      for (const b of booked) {
        if (b.t > now) {
          b.v.release(now)
          b.v = play(band, ac, g, { midi: b.midi, vel: b.vel, t: b.t, len: b.len }, false, depth)
        } else b.v.release(now + 0.04)
      }
      booked = booked.filter((b) => b.t > now)
    }
    try { localStorage.setItem(BAND_KEY, id) } catch {}
    bandListeners.forEach((l) => l())
  },
  onBand(l: () => void) { bandListeners.add(l); return () => { bandListeners.delete(l) } },
  /** every struck note, as it sounds (for the hymn board's pulse) */
  onNote(l: (melody: boolean) => void) { noteListeners.add(l); return () => { noteListeners.delete(l) } },
  onHymn(l: (h: Hymn) => void) { hymnListeners.add(l); return () => { hymnListeners.delete(l) } },
  start() {
    if (timer || typeof AudioContext === 'undefined') return
    const ac = audio(), now = ac.currentTime
    const g = ac.createGain(), warm = ac.createBiquadFilter(), verb = ac.createConvolver(), wet = ac.createGain()
    warm.type = 'lowpass'; warm.frequency.value = 3200; warm.Q.value = 0.4
    verb.buffer = noise(ac, 3.2, 2.6); wet.gain.value = 0.35
    const dest = musicOut(ac)
    g.connect(warm); warm.connect(dest); warm.connect(verb).connect(wet).connect(dest)
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(LEVEL, now + 1) // heard within a second of sound coming on
    // tape wobble: a slow, shallow pitch drift shared by every note
    const lfo = ac.createOscillator(), depth = ac.createGain()
    lfo.frequency.value = 0.27; depth.gain.value = 1.5; lfo.connect(depth); lfo.start(now)
    // a breath of hiss
    const hiss = ac.createBufferSource(), hp = ac.createBiquadFilter(), hg = ac.createGain()
    hiss.buffer = noise(ac, 2); hiss.loop = true; hp.type = 'bandpass'; hp.frequency.value = 5000; hp.Q.value = 0.3; hg.gain.value = 0.008
    hiss.connect(hp).connect(hg).connect(g); hiss.start(now)
    parts = [lfo, hiss]
    bus = g
    booking = { ac, g, depth }
    queue = []; verseEnd = now + 0.15
    const tick = () => {
      const now = ac.currentTime
      // after a stall (a busy main thread, a throttled timer), drop what is already late rather than cram it in
      queue = queue.filter((e) => e.t >= now)
      if (!queue.length && verseEnd < now) verseEnd = now + 0.1
      // the next verse is booked as the current one ends, so the music never stops between them
      if (!queue.length && verseEnd < now + LOOKAHEAD) {
        const h = HYMNS[track]
        const { events, length } = arrangeVerse(h, played)
        const t0 = verseEnd
        queue = events.map((e) => ({ midi: e.midi, at: 0, vel: e.vel, len: e.len, melody: e.melody, t: t0 + e.t }))
        verseEnd = t0 + length
        if (h !== nowPlaying) { nowPlaying = h; hymnListeners.forEach((l) => l(h)) }
        // the same record, verse after verse, until someone changes it in the Song School
        played = (played + 1) % VERSES
      }
      if (booked.length > 64) booked = booked.filter((b) => b.end > now)
      while (queue.length && queue[0].t < now + LOOKAHEAD) {
        const e = queue.shift()!
        const v = play(band, ac, g, { midi: e.midi, vel: e.vel, t: e.t, len: e.len }, false, depth)
        const melody = !!e.melody, wait = Math.max(0, (e.t - now) * 1000)
        const cue = setTimeout(() => noteListeners.forEach((l) => l(melody)), wait)
        booked.push({ t: e.t, end: e.t + e.len + 1, midi: e.midi, vel: e.vel, len: e.len, v, cue })
      }
    }
    tick(); timer = setInterval(tick, 250)
  },
  stop() {
    if (!timer) return
    clearInterval(timer); timer = undefined
    for (const b of booked) clearTimeout(b.cue)
    booked = []; booking = null
    const g = bus!, ac = audio(), t = ac.currentTime, stopping = parts
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 1.5)
    setTimeout(() => { stopping.forEach((p) => p.stop()); g.disconnect() }, 1800)
    bus = null; parts = []
  },
}
