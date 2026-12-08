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
 * How loud the music is, the way a cathedral organ does it: a swell box. The pipes sit behind shutters;
 * opening them lets the sound out, louder and brighter together. 0 is shut (sound off), 1 wide open;
 * the piano was designed at 0.7.
 */
const SWELL_KEY = 'pf.swell'
const DEFAULT_SWELL = 0.7
let musicGain: GainNode | null = null
let musicTone: BiquadFilterNode | null = null
const gainAt = (v: number) => (v <= 0.7 ? Math.pow(v / 0.7, 1.6) : 1 + ((v - 0.7) / 0.3) * 0.4)
const cutoffAt = (v: number) => 600 * Math.pow(20, v) // muffled when nearly shut, open and bright at the top
/** the music's own path: through the shutters (a low-pass) and its level, then the shared limiter */
export function musicOut(ac: AudioContext): AudioNode {
  if (musicTone) return musicTone
  const v = swell.level()
  musicTone = ac.createBiquadFilter(); musicTone.type = 'lowpass'; musicTone.Q.value = 0.5; musicTone.frequency.value = cutoffAt(v)
  musicGain = ac.createGain(); musicGain.gain.value = gainAt(v)
  musicTone.connect(musicGain).connect(output(ac))
  return musicTone
}
const swellListeners = new Set<(v: number) => void>()
export const swell = {
  /** how far open the visitor left the shutters (kept while the sound is off) */
  level(): number {
    try { const n = Number(localStorage.getItem(SWELL_KEY) ?? NaN); return n > 0 && n <= 1 ? n : DEFAULT_SWELL } catch { return DEFAULT_SWELL }
  },
  /** what the box shows: shut while the sound is off */
  shown(): number { return sound.enabled() ? swell.level() : 0 },
  /** set from a gesture: shutting it switches the sound off, opening it switches it on */
  set(v: number) {
    v = Math.max(0, Math.min(1, v))
    if (v < 0.04) { if (sound.enabled()) sound.set(false); swellListeners.forEach((l) => l(0)); return }
    try { localStorage.setItem(SWELL_KEY, v.toFixed(3)) } catch {}
    if (musicGain && musicTone) {
      const t = musicGain.context.currentTime
      musicGain.gain.setTargetAtTime(gainAt(v), t, 0.06)
      musicTone.frequency.setTargetAtTime(cutoffAt(v), t, 0.06)
    }
    if (!sound.enabled()) sound.set(true)
    swellListeners.forEach((l) => l(v))
  },
  subscribe(l: (v: number) => void) {
    swellListeners.add(l)
    const off = sound.subscribe(() => l(swell.shown()))
    return () => { swellListeners.delete(l); off() }
  },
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
}
let last = -Infinity
const verbs = new Map<number, AudioBuffer>()
export const NOTE_THROTTLE_MS = 120
/** C major pentatonic, C4 up: any sequence of these sounds like a melody */
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25]

function tone(base: number, decay: number, level: number, len = 1.2) {
  const ac = audio(), t = ac.currentTime
  if (ac.state !== 'running') void ac.resume().catch(() => {}) // notes come from clicks, so this is a gesture
  const out = ac.createGain(); out.gain.value = level * NOTE_GAIN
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
  set(on: boolean) {
    try { localStorage.setItem(KEY, on ? '1' : '0') } catch {}
    if (on) unlockAudio() // first, so listeners (the background piano) find the context ready
    listeners.forEach((l) => l(on))
  },
  subscribe(l: (on: boolean) => void) { listeners.add(l); return () => { listeners.delete(l) } },
  /** A soft tone with reverb sized to the room you entered. */
  roomTone(size: Size) {
    if (!sound.enabled() || typeof AudioContext === 'undefined') return
    last = Date.now()
    tone(size === 'large' ? 196 : size === 'medium' ? 262 : 392, DECAY[size], 0.25)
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
