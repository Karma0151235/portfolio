'use client'
/**
 * The Music Room's instruments, all synthesised: no samples, so each costs a few lines rather than megabytes.
 * Every voice has the same shape: schedule a note at `t` for `len` seconds (the record's notes), or hold it
 * until `release` is called (the visitor's keys).
 */

export type InstrumentId = 'piano' | 'harp' | 'organ' | 'choir'
export const INSTRUMENTS: { id: InstrumentId; name: string; how: string }[] = [
  { id: 'piano', name: 'Piano', how: 'paired, slightly detuned partials, the upper ones dying first' },
  { id: 'harp', name: 'Harp', how: 'a plucked string: a burst of noise, fed back through a delay as long as one wave' },
  { id: 'organ', name: 'Organ', how: 'pipe ranks an octave apart and above, like pulled stops, speaking slowly' },
  { id: 'choir', name: 'Choir', how: 'three voices a few cents apart, through the resonances of an open "ah", with vibrato' },
]

export const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)

export type Note = { midi: number; vel: number; t: number; len: number }
/** a sounding note: `release(at)` lets it go (for held keys); scheduled notes end by themselves */
export type Voice = { release(at: number): void }

/** the final stage of every note: a gain that can be let go; disconnects when its sources have all ended */
function envelope(ac: AudioContext, dest: AudioNode, sources: number, releaseTime: number) {
  const env = ac.createGain()
  env.connect(dest)
  let ringing = sources
  const ended = () => { if (--ringing === 0) env.disconnect() }
  const stoppers: ((at: number) => void)[] = []
  return {
    env, ended,
    /** the level the note holds at: a release fades from here (the gain's live value is wrong for a release booked ahead) */
    sustain: 1,
    onStop(fn: (at: number) => void) { stoppers.push(fn) },
    release(at: number) {
      const g = env.gain
      g.cancelScheduledValues(at); g.setValueAtTime(this.sustain, at); g.linearRampToValueAtTime(0, at + releaseTime)
      stoppers.forEach((s) => s(at + releaseTime + 0.05))
    },
  }
}

/* ---------- piano ---------- */

function piano(ac: AudioContext, dest: AudioNode, n: Note, held: boolean, wow?: AudioNode): Voice {
  const f = hz(n.midi), partials = [[1, 1, 1], [2, 0.28, 0.55], [3, 0.08, 0.3], [4, 0.03, 0.18]]
  const len = held ? 6 : n.len
  const e = envelope(ac, dest, partials.length * 2, 0.25)
  e.env.gain.value = 1
  partials.forEach(([r, a, life]) => {
    const g = ac.createGain(), end = n.t + len * life
    g.gain.setValueAtTime(0, n.t)
    g.gain.linearRampToValueAtTime(a * n.vel * 0.5, n.t + 0.018)
    g.gain.exponentialRampToValueAtTime(0.0001, end)
    g.connect(e.env)
    for (const cents of [-3.5, 3.5]) {
      const o = ac.createOscillator()
      o.type = 'sine'; o.frequency.value = f * r; o.detune.value = cents + (r - 1) * 2
      if (wow) wow.connect(o.detune)
      o.connect(g); o.start(n.t); o.stop(end + 0.1)
      e.onStop((at) => { try { o.stop(Math.min(at, end + 0.1)) } catch {} })
      // let finished notes go: a shared wobble would otherwise hold every note ever played
      o.onended = () => { if (wow) wow.disconnect(o.detune); g.disconnect(); e.ended() }
    }
  })
  return e
}

/* ---------- harp: Karplus-Strong ---------- */

const strings = new Map<string, AudioBuffer>()
/** one plucked string at this pitch, rung out once and kept: a delay line one wavelength long, averaged as it goes round */
export function pluck(ac: BaseAudioContext, midi: number, seconds = 2.6): AudioBuffer {
  const key = `${ac.sampleRate}:${midi}`
  const hit = strings.get(key)
  if (hit) return hit
  const sr = ac.sampleRate, len = Math.floor(sr * seconds), buf = ac.createBuffer(1, len, sr), y = buf.getChannelData(0)
  // the averaging adds half a sample of delay; the rest is split between whole and fractional samples
  const period = sr / hz(midi) - 0.5, P = Math.floor(period), frac = period - P
  const decay = Math.pow(0.001, 1 / (seconds * hz(midi))) // about -60 dB by the end, whatever the pitch
  let prev = 0
  for (let i = 0; i <= P + 1 && i < len; i++) { const r = Math.random() * 2 - 1; y[i] = 0.5 * (r + prev); prev = r } // a soft pluck
  for (let i = P + 2; i < len; i++) {
    const a = 0.5 * (y[i - P] + y[i - P - 1]), b = 0.5 * (y[i - P - 1] + y[i - P - 2])
    y[i] = decay * ((1 - frac) * a + frac * b)
  }
  strings.set(key, buf)
  return buf
}

function harp(ac: AudioContext, dest: AudioNode, n: Note, held: boolean): Voice {
  const src = ac.createBufferSource(), tone = ac.createBiquadFilter()
  src.buffer = pluck(ac, n.midi)
  tone.type = 'lowpass'; tone.frequency.value = Math.min(9000, hz(n.midi) * 9); tone.Q.value = 0.3
  const e = envelope(ac, dest, 1, 0.6)
  e.env.gain.value = e.sustain = n.vel * 2.4
  src.connect(tone).connect(e.env)
  src.start(n.t)
  // a harp string rings on; a scheduled note is damped a little after its written length
  if (!held) e.release(n.t + Math.max(n.len * 1.6, 0.8))
  e.onStop((at) => { try { src.stop(at) } catch {} })
  src.onended = () => { tone.disconnect(); e.ended() }
  return e
}

/* ---------- organ ---------- */

function organ(ac: AudioContext, dest: AudioNode, n: Note, held: boolean): Voice {
  const f = hz(n.midi), ranks = [[0.5, 0.3], [1, 1], [2, 0.45], [3, 0.18], [4, 0.14]] // 16' 8' 4' 2 2/3' 2'
  const e = envelope(ac, dest, ranks.length, 0.14)
  const g = e.env.gain, level = (e.sustain = n.vel * 0.21)
  g.setValueAtTime(0, n.t); g.linearRampToValueAtTime(level, n.t + 0.06) // pipes speak quickly but not at once
  for (const [r, a] of ranks) {
    const o = ac.createOscillator(), og = ac.createGain()
    o.type = 'sine'; o.frequency.value = f * r; o.detune.value = (r - 1) * 1.5
    og.gain.value = a
    o.connect(og).connect(e.env)
    o.start(n.t)
    e.onStop((at) => { try { o.stop(at) } catch {} })
    o.onended = () => { og.disconnect(); e.ended() }
  }
  if (!held) e.release(n.t + Math.max(0.1, n.len - 0.05))
  return e
}

/* ---------- choir ---------- */

/** the resonances of an open "ah": frequency, sharpness, level */
const AH = [[730, 9, 1], [1090, 11, 0.5], [2440, 14, 0.22], [3400, 16, 0.08]]

function choir(ac: AudioContext, dest: AudioNode, n: Note, held: boolean): Voice {
  const f = hz(n.midi), voices = [-9, 0, 8]
  const e = envelope(ac, dest, voices.length + 1, 0.35)
  const g = e.env.gain, level = (e.sustain = n.vel * 1.12)
  g.setValueAtTime(0, n.t); g.linearRampToValueAtTime(level, n.t + 0.16) // voices swell in
  const mouth = ac.createGain(); mouth.gain.value = 1
  const formants = AH.map(([fq, q, a]) => {
    const bp = ac.createBiquadFilter(), fg = ac.createGain()
    bp.type = 'bandpass'; bp.frequency.value = fq; bp.Q.value = q; fg.gain.value = a * 3.2
    mouth.connect(bp).connect(fg).connect(e.env)
    return [bp, fg] as const
  })
  // vibrato, a little late to start, as singers do
  const vib = ac.createOscillator(), depth = ac.createGain()
  vib.frequency.value = 5.1 + Math.random() * 0.4
  depth.gain.setValueAtTime(0, n.t); depth.gain.linearRampToValueAtTime(14, n.t + 0.45)
  vib.connect(depth)
  vib.start(n.t)
  e.onStop((at) => { try { vib.stop(at) } catch {} })
  vib.onended = () => e.ended()
  for (const cents of voices) {
    const o = ac.createOscillator(), og = ac.createGain()
    o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = cents
    depth.connect(o.detune)
    og.gain.value = 0.33
    o.connect(og).connect(mouth)
    o.start(n.t)
    e.onStop((at) => { try { o.stop(at) } catch {} })
    // the vibrato and the mouth are shared by this note's three voices: let them go with the last one
    o.onended = () => { og.disconnect(); e.ended(); if (--live === 0) { depth.disconnect(); mouth.disconnect(); formants.forEach(([b, fg]) => { b.disconnect(); fg.disconnect() }) } }
  }
  let live = voices.length
  if (!held) e.release(n.t + Math.max(0.15, n.len - 0.1))
  return e
}

/**
 * Sound one note on an instrument. Scheduled (`held` false) notes end on their own after `len`;
 * held notes sound until `release`. `wow` is the record's tape drift, which only the piano rides.
 */
export function play(id: InstrumentId, ac: AudioContext, dest: AudioNode, n: Note, held = false, wow?: AudioNode): Voice {
  switch (id) {
    case 'harp': return harp(ac, dest, n, held)
    case 'organ': return organ(ac, dest, n, held)
    case 'choir': return choir(ac, dest, n, held)
    default: return piano(ac, dest, n, held, wow)
  }
}
