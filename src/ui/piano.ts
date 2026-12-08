'use client'
import { HYMNS, arrangeVerse, type Hymn } from './hymns'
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
/** the record on the platter, and how many of its verses have been booked */
const RECORD_KEY = 'pf.record'
/** the record left on the platter last visit, or the first (a folk air) */
const saved = () => { try { return Math.max(0, HYMNS.findIndex((h) => h.id === localStorage.getItem(RECORD_KEY))) } catch { return 0 } }
let track = typeof window === 'undefined' ? 0 : saved(), played = 0
let nowPlaying: Hymn = HYMNS[track]
/** the booked-but-unplayed events of the verse in hand, absolute times */
let queue: (NoteEvent & { t: number })[] = []
let verseEnd = 0
const noteListeners = new Set<(melody: boolean) => void>()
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
    if (ctxNow() !== null) verseEnd = ctxNow()! + 0.35
    hymnListeners.forEach((l) => l(nowPlaying))
  },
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
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(LEVEL, now + 5)
    // tape wobble: a slow, shallow pitch drift shared by every note
    const lfo = ac.createOscillator(), depth = ac.createGain()
    lfo.frequency.value = 0.27; depth.gain.value = 1.5; lfo.connect(depth); lfo.start(now)
    // a breath of hiss
    const hiss = ac.createBufferSource(), hp = ac.createBiquadFilter(), hg = ac.createGain()
    hiss.buffer = noise(ac, 2); hiss.loop = true; hp.type = 'bandpass'; hp.frequency.value = 5000; hp.Q.value = 0.3; hg.gain.value = 0.008
    hiss.connect(hp).connect(hg).connect(g); hiss.start(now)
    parts = [lfo, hiss]
    bus = g
    queue = []; verseEnd = now + 0.4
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
      while (queue.length && queue[0].t < now + LOOKAHEAD) {
        const e = queue.shift()!
        strike(ac, g, depth, e, e.t)
        const melody = !!e.melody, wait = Math.max(0, (e.t - now) * 1000)
        setTimeout(() => noteListeners.forEach((l) => l(melody)), wait)
      }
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
