'use client'

const KEY = 'pf.sound'
type Size = 'small' | 'medium' | 'large'
const DECAY: Record<Size, number> = { small: 0.6, medium: 1.6, large: 3.2 }

let ctx: AudioContext | null = null
/** the one AudioContext the site shares (click notes and the background piano) */
export const audio = () => (ctx ??= new AudioContext())
let master: AudioNode | null = null
/** everything the site plays goes through one gentle limiter, so louder notes over the music never clip */
export function output(ac: AudioContext): AudioNode {
  if (master) return master
  const lim = ac.createDynamicsCompressor()
  lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.25
  lim.connect(ac.destination)
  return (master = lim)
}
/**
 * Two levels, each 0..1, kept apart: the music (the record) and the sound effects (click notes, the bell). There is no stored master:
 * the master *is* the louder of the two, which is how the balance in the sound menu draws it (the pivot's
 * height), so every pair of levels can be reached. The on/off chip mutes everything, independently.
 */
const MUSIC_KEY = 'pf.music'
const CLICKS_KEY = 'pf.clicks'
/** the lid's old key: how far open it was left, read once so returning visitors keep their level */
const LID_KEY = 'pf.lid'
const OPEN_KEY = 'pf.lid.open'
const DEFAULT_MUSIC = 0.7
const DEFAULT_CLICKS = 0.3
const unit = (raw: string | null, fallback: number) => { const n = Number(raw ?? NaN); return raw !== null && n >= 0 && n <= 1 ? n : fallback }
const read = (key: string, fallback: number) => { try { return unit(localStorage.getItem(key), fallback) } catch { return fallback } }
const write = (key: string, v: number) => { try { localStorage.setItem(key, String(v)) } catch {} }
/** levels snap to 5%, so the balance comes to rest on a readable value */
const snap = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 20) / 20

let musicGain: GainNode | null = null
let musicTone: BiquadFilterNode | null = null
const gainAt = (v: number) => (v <= 0.7 ? Math.pow(v / 0.7, 1.6) : 1 + ((v - 0.7) / 0.3) * 0.4)
const cutoffAt = (v: number) => 600 * Math.pow(20, v) // muffled when nearly closed, open and bright at the top
/** the music's own path: under the lid (a low-pass) and its level, then the shared limiter */
export function musicOut(ac: AudioContext): AudioNode {
  if (musicTone) return musicTone
  const v = levels.music()
  musicTone = ac.createBiquadFilter(); musicTone.type = 'lowpass'; musicTone.Q.value = 0.5; musicTone.frequency.value = cutoffAt(v)
  musicGain = ac.createGain(); musicGain.gain.value = gainAt(v)
  musicTone.connect(musicGain).connect(output(ac))
  return musicTone
}
const levelListeners = new Set<() => void>()
const changed = () => levelListeners.forEach((l) => l())

export const levels = {
  music(): number {
    try {
      const own = localStorage.getItem(MUSIC_KEY)
      if (own !== null) return unit(own, DEFAULT_MUSIC)
      return unit(localStorage.getItem(LID_KEY), DEFAULT_MUSIC) // carried over from when the lid was the only control
    } catch { return DEFAULT_MUSIC }
  },
  /** every sound effect (click notes, the bell); stored under its old key so settings carry over */
  sfx: () => read(CLICKS_KEY, DEFAULT_CLICKS),
  /** the louder of the two: the balance's pivot */
  master: () => Math.max(levels.music(), levels.sfx()),
  /** set either or both (snapped to 5%); music changes reach the record at once */
  set({ music, sfx }: { music?: number; sfx?: number }) {
    if (music !== undefined) {
      music = snap(music)
      write(MUSIC_KEY, music)
      if (music > 0) write(OPEN_KEY, music)
      if (musicGain && musicTone) {
        const t = musicGain.context.currentTime
        musicGain.gain.setTargetAtTime(gainAt(music), t, 0.06)
        musicTone.frequency.setTargetAtTime(cutoffAt(music), t, 0.06)
      }
    }
    if (sfx !== undefined) write(CLICKS_KEY, snap(sfx))
    changed()
  },
  subscribe(l: () => void) {
    levelListeners.add(l)
    const off = sound.subscribe(l)
    return () => { levelListeners.delete(l); off() }
  },
}

/**
 * The balance's geometry from the two levels, and back. `tilt` runs -1..1: below 0 the music end is down
 * (music the louder), above 0 the sfx end; at full tilt the high end is silent.
 */
export function toBalance(music: number, sfx: number) {
  const master = Math.max(music, sfx)
  if (master === 0) return { master, tilt: 0 }
  return { master, tilt: music >= sfx ? -(1 - sfx / music) : 1 - music / sfx }
}
export function fromBalance(master: number, tilt: number) {
  const t = Math.max(-1, Math.min(1, tilt))
  return { music: master * (t <= 0 ? 1 : 1 - t), sfx: master * (t >= 0 ? 1 : 1 + t) }
}

/**
 * Whether the needle is on the record: lift it and the music stops while click notes carry on. Down by default,
 * so switching sound on plays the record, as it always has.
 */
const NEEDLE_KEY = 'pf.needle'
export const needle = {
  down(): boolean { try { return localStorage.getItem(NEEDLE_KEY) !== '0' } catch { return true } },
  set(on: boolean) { try { localStorage.setItem(NEEDLE_KEY, on ? '1' : '0') } catch {} changed() },
}
/** whether the record should be sounding: sound on, needle down, and the music above silence */
export const musicOn = () => sound.enabled() && needle.down() && levels.music() > 0

/**
 * The turntable's dust cover, the music's own volume: closed, the record is muffled to silence; lift it and the
 * sound comes out, louder and brighter together. It only ever moves the music, never the click notes.
 */
export const lid = {
  /** the music's level */
  level: () => levels.music(),
  /** where the lid stands: closed while the sound is off */
  shown(): number { return sound.enabled() ? levels.music() : 0 },
  /** set from a gesture. Lifting it is a wish to hear the record, so it switches the sound (and the needle) on */
  set(v: number) {
    v = v < 0.04 ? 0 : Math.min(1, v)
    levels.set({ music: v })
    if (v > 0) { if (!needle.down()) needle.set(true); if (!sound.enabled()) sound.set(true) }
  },
  /** open it again to where it was last left open */
  reopen() { lid.set(read(OPEN_KEY, levels.music() || DEFAULT_MUSIC) || DEFAULT_MUSIC) },
  subscribe: (l: () => void) => levels.subscribe(l),
}

/** the sound effects' level (click notes and the bell), under its own name (most of the site only cares about this one) */
export const sfx = {
  level: () => levels.sfx(),
  set: (v: number) => levels.set({ sfx: v }),
  subscribe: (l: () => void) => levels.subscribe(l),
}

/** how loud the click notes are, relative to their design levels */
const NOTE_GAIN = 2.2
/** the shared context if a gesture has created it yet, without creating one */
export const existingAudio = () => ctx
/**
 * Call from inside a user gesture: creates the context if needed and asks the browser to let it run.
 * Safe to call on every gesture; browsers that refuse one gesture accept a later one.
 */
export function unlockAudio() {
  if (typeof AudioContext === 'undefined') return
  // iOS: sound the visitor switched on plays through the silent switch (Safari 17+)
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (session) session.type = 'playback'
  const ac = audio()
  if (ac.state !== 'running') void ac.resume().catch(() => {})
  // iPhones let audio run only once a sound has actually started inside a tap: one silent sample does it
  try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, ac.sampleRate); s.connect(ac.destination); s.start() } catch {}
}
/** sound is on, but the browser hasn't let it play yet (no press since the page loaded, or it suspended it since) */
export const audioHeld = () => sound.enabled() && typeof AudioContext !== 'undefined' && (ctx === null || ctx.state !== 'running')
/**
 * A browser can put the audio to sleep while sound is on: Safari after the speakers change or a tab sits idle, any
 * of them after the page was in the background. Every press or key on the page is a gesture that may wake it, so
 * held sound comes back on the next touch, wherever it lands.
 */
if (typeof window !== 'undefined') {
  const wake = () => { if (ctx && audioHeld()) unlockAudio() }
  for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, wake, { capture: true, passive: true })
}
let last = -Infinity, lastKey = -Infinity, lastOoh = -Infinity
/** where the choir sings (its room), and the voice that sang last */
let stalls: GainNode | null = null, singing: GainNode | null = null
const verbs = new Map<number, AudioBuffer>()
export const NOTE_THROTTLE_MS = 120
/** C major pentatonic, C4 up: any sequence of these sounds like a melody */
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25]
const CHOIR = [...SCALE, 783.99, 880]

function tone(base: number, decay: number, level: number, len = 1.2) {
  if (sfx.level() === 0) return
  const ac = audio(), t = ac.currentTime
  if (ac.state !== 'running') void ac.resume().catch(() => {}) // notes come from clicks, so this is a gesture
  const out = ac.createGain(); out.gain.value = level * NOTE_GAIN * sfx.level()
  const verb = ac.createConvolver()
  if (!verbs.has(decay)) verbs.set(decay, impulse(ac, decay))
  verb.buffer = verbs.get(decay)!
  const wet = ac.createGain(); wet.gain.value = 0.7
  const dest = output(ac)
  out.connect(dest); verb.connect(wet).connect(dest)
  ;[[1, 1], [2, 0.35], [3, 0.12]].forEach(([r, a]) => {
    const o = ac.createOscillator(), g = ac.createGain()
    o.type = 'sine'; o.frequency.value = base * r
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * 0.5, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g); g.connect(out); g.connect(verb); o.start(t); o.stop(t + len + 0.2)
  })
}
const listeners = new Set<(on: boolean) => void>()

/**
 * A church bell, struck once: the partials of a tuned bell (hum an octave below the prime, a minor-third tierce,
 * the quint, the nominal an octave above), each dying away at its own rate, the low ones longest; a short
 * clapper strike on top; the large room's reverb behind it. `level` is the final gain.
 */
const BELL: [ratio: number, amp: number, decay: number][] = [
  [0.5, 0.45, 9], [1, 0.5, 6.5], [1.2, 0.42, 5], [1.5, 0.2, 3.2], [2, 0.55, 4.2], [2.5, 0.14, 2.2], [3, 0.12, 1.6], [4.2, 0.07, 1],
]
export function bellVoice(ac: AudioContext, dest: AudioNode, level: number, prime = 220) {
  const t = ac.currentTime
  const out = ac.createGain(); out.gain.value = level
  const verb = ac.createConvolver()
  if (!verbs.has(3.2)) verbs.set(3.2, impulse(ac, 3.2))
  verb.buffer = verbs.get(3.2)!
  const wet = ac.createGain(); wet.gain.value = 0.8
  out.connect(dest); out.connect(verb); verb.connect(wet).connect(dest)
  BELL.forEach(([r, a, d], i) => {
    // the hum gets a slightly detuned twin: the slow beating a real bell has
    for (const cents of i === 0 ? [-3, 3] : [0]) {
      const o = ac.createOscillator(), g = ac.createGain()
      o.type = 'sine'; o.frequency.value = prime * r; o.detune.value = cents
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * (i === 0 ? 0.6 : 1), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d)
      o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.1)
    }
  })
  // the clapper: a short, bright knock
  const knock = ac.createBufferSource(), bp = ac.createBiquadFilter(), kg = ac.createGain()
  knock.buffer = impulse(ac, 0.06); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.2
  kg.gain.setValueAtTime(0.5, t); kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08)
  knock.connect(bp).connect(kg).connect(out); knock.start(t)
}

function impulse(ac: AudioContext, seconds: number) {
  const len = Math.floor(ac.sampleRate * seconds), buf = ac.createBuffer(2, len, ac.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
  }
  return buf
}

export const sound = {
  enabled(): boolean {
    try { return localStorage.getItem(KEY) === '1' } catch { return false }
  },
  /** `quiet`: sound given back by the site (the tour closing), not switched on by the visitor: no confirming note */
  set(on: boolean, { quiet = false }: { quiet?: boolean } = {}) {
    try { localStorage.setItem(KEY, on ? '1' : '0') } catch {}
    if (on) unlockAudio() // first, so listeners (the background piano) find the context ready
    listeners.forEach((l) => l(on))
    // a soft note the moment sound comes on, so the visitor hears it worked before the music fades in
    if (on && !quiet && typeof AudioContext !== 'undefined') { last = Date.now(); tone(SCALE[5], DECAY.medium, 0.16, 0.9) }
  },
  subscribe(l: (on: boolean) => void) { listeners.add(l); return () => { listeners.delete(l) } },
  /** A soft tone with reverb sized to the room you entered. */
  roomTone(size: Size) {
    if (!sound.enabled() || typeof AudioContext === 'undefined') return
    last = Date.now()
    tone(size === 'large' ? 196 : size === 'medium' ? 262 : 392, DECAY[size], 0.25)
  },
  /** one soft low note as the dark-mode ink wells out, at the sfx level */
  ink() {
    if (!sound.enabled() || typeof AudioContext === 'undefined') return
    last = Date.now()
    tone(131, DECAY.large, 0.18, 1.6)
  },
  /** the bell at the west door, at the sfx level */
  bell() {
    if (!sound.enabled() || typeof AudioContext === 'undefined' || sfx.level() === 0) return
    const ac = audio()
    if (ac.state !== 'running') void ac.resume().catch(() => {}) // rung by a tap, so this is a gesture
    bellVoice(ac, output(ac), 0.5 * NOTE_GAIN * sfx.level())
  },
  /**
   * The pointer coming onto a room of the model: a distant "ooh" that swells and fades, `i` its step of the scale. The
   * last room's voice gives way to the next, so a sweep is a line and not a chord. A hover is not a gesture, so this
   * never wakes the audio: until the visitor has clicked something, it stays silent.
   */
  ooh(i: number) {
    const ac = existingAudio()
    if (!ac || ac.state !== 'running' || !sound.enabled() || sfx.level() === 0) return
    const now = Date.now()
    if (now - lastOoh < 60) return
    lastOoh = now
    if (!stalls) {
      const dry = ac.createGain(), verb = ac.createConvolver(), wet = ac.createGain()
      verb.buffer = impulse(ac, 1.3); wet.gain.value = 0.5
      dry.connect(output(ac)); dry.connect(verb); verb.connect(wet); wet.connect(output(ac))
      stalls = dry
    }
    const t = ac.currentTime, step = Math.max(0, Math.min(CHOIR.length - 1, i)), f = CHOIR[step], voice = ac.createGain(), mouth = ac.createBiquadFilter()
    singing?.gain.setTargetAtTime(0, t, 0.09)
    singing = voice
    voice.gain.value = 0.15 * 1.07 ** step * NOTE_GAIN * sfx.level() // the mouth softens the high notes: give some of it back
    mouth.type = 'lowpass'; mouth.frequency.value = 950
    mouth.connect(voice); voice.connect(stalls)
    // three singers a hair apart, and one an octave down
    for (const [type, hz, cents, amp] of [['triangle', f, -7, 0.25], ['triangle', f, 0, 0.25], ['triangle', f, 6, 0.25], ['sine', f / 2, 0, 0.14]] as const) {
      const o = ac.createOscillator(), g = ac.createGain()
      o.type = type; o.frequency.value = hz; o.detune.value = cents
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75)
      o.connect(g); g.connect(mouth); o.start(t); o.stop(t + 0.77)
    }
  },
  /** a key pressed while writing: one dry, very quiet pluck, short enough that fast typing stays a patter and not a chord */
  key(i: number, soft = false) {
    if (!sound.enabled() || typeof AudioContext === 'undefined' || sfx.level() === 0) return
    const now = Date.now()
    if (now - lastKey < 28) return
    lastKey = now
    const ac = audio(), t = ac.currentTime
    if (ac.state !== 'running') void ac.resume().catch(() => {}) // a key press is a gesture
    const o = ac.createOscillator(), g = ac.createGain(), len = soft ? 0.09 : 0.2
    o.type = 'triangle'; o.frequency.value = SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length] * (soft ? 0.5 : 1)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((soft ? 0.035 : 0.05) * NOTE_GAIN * sfx.level(), t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(output(ac)); o.start(t); o.stop(t + len + 0.02)
  },
  /**
   * A short note for an interaction. `i` picks a step of the pentatonic scale, so moving across items plays a melody;
   * 'back' sits an octave lower, 'load' is a quiet high confirmation. Never more than one per NOTE_THROTTLE_MS.
   */
  note(i: number, kind: 'open' | 'back' | 'load' = 'open') {
    if (!sound.enabled() || typeof AudioContext === 'undefined') return
    const now = Date.now()
    if (now - last < NOTE_THROTTLE_MS) return
    last = now
    const f = SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length]
    if (kind === 'back') tone(f / 2, DECAY.medium, 0.2, 1.0)
    else if (kind === 'load') tone(f * 2, DECAY.small, 0.12, 0.6)
    else tone(f, DECAY.medium, 0.22, 1.1)
  },
}
