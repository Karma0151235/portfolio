/**
 * Makes the film's sound effects from arithmetic, as the site makes its own music: `pnpm sfx` writes public/sfx/*.wav.
 * Nothing is sampled, so nothing needs a licence. The noise is seeded, so the files come out the same every time.
 */
import { mkdirSync, writeFileSync } from 'node:fs'

const SR = 48000, TAU = Math.PI * 2
type Mono = Float64Array
let seed = 7
const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 31 - 1 }
const make = (sec: number, at: (t: number) => number): Mono => Float64Array.from({ length: Math.round(sec * SR) }, (_, i) => at(i / SR))
const mix = (...xs: Mono[]): Mono => Float64Array.from({ length: Math.max(...xs.map((x) => x.length)) }, (_, i) => xs.reduce((n, x) => n + (x[i] ?? 0), 0))
/** a sine that falls away, with a short soft start */
const tone = (sec: number, hz: number, amp: number, decay: number, attack = 0.002) =>
  make(sec, (t) => amp * Math.sin(TAU * hz * t) * Math.exp(-t / decay) * Math.min(1, t / attack))

/** noise through a band-pass whose centre moves with time, shaped by a level */
function sweep(sec: number, hz: (t: number) => number, q: number, level: (t: number) => number): Mono {
  let low = 0, band = 0
  return make(sec, (t) => {
    const g = 2 * Math.sin(Math.PI * Math.min(0.24, hz(t) / SR))
    for (let i = 0; i < 2; i++) { low += g * band; band += g * (noise() - low - band / q) }
    return band * level(t)
  })
}
const hump = (t: number, peak: number, end: number) => t < peak ? Math.sin((t / peak) * Math.PI / 2) ** 2 : t < end ? Math.cos(((t - peak) / (end - peak)) * Math.PI / 2) ** 2 : 0

/** a small stone room: four combs and two all-passes a side, the sides a little apart */
function room(dry: Mono, wet: number, decay: number): [Mono, Mono] {
  const n = dry.length + Math.round(SR * decay)
  const side = (off: number) => {
    const out = new Float64Array(n)
    for (const d of [1557, 1617, 1491, 1422]) {
      const buf = new Float64Array(d + off), fb = 10 ** ((-3 * (d + off)) / (SR * decay))
      let damp = 0
      for (let i = 0, p = 0; i < n; i++, p = (p + 1) % buf.length) { const y = buf[p]; damp = y * 0.6 + damp * 0.4; buf[p] = (dry[i] ?? 0) + damp * fb; out[i] += y / 4 }
    }
    for (const d of [225, 556]) {
      const buf = new Float64Array(d + off)
      for (let i = 0, p = 0; i < n; i++, p = (p + 1) % buf.length) { const y = buf[p], x = out[i]; buf[p] = x + y * 0.5; out[i] = y - x * 0.5 }
    }
    return out.map((v, i) => (dry[i] ?? 0) + v * wet)
  }
  return [side(0), side(23)]
}

function save(name: string, [l, r]: [Mono, Mono], peak: number) {
  let top = 0
  for (let i = 0; i < l.length; i++) top = Math.max(top, Math.abs(l[i]), Math.abs(r[i]))
  // nothing is left hanging: the last 20 ms fade to silence
  const fade = SR * 0.02, b = Buffer.alloc(44 + l.length * 4)
  b.write('RIFF', 0); b.writeUInt32LE(36 + l.length * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34)
  b.write('data', 36); b.writeUInt32LE(l.length * 4, 40)
  for (let i = 0; i < l.length; i++) {
    const g = (peak / top) * Math.min(1, (l.length - i) / fade) * 32767
    b.writeInt16LE(Math.round(l[i] * g), 44 + i * 4); b.writeInt16LE(Math.round(r[i] * g), 46 + i * 4)
  }
  writeFileSync(`${OUT}${name}.wav`, b)
  console.log(`${name}: ${(l.length / SR).toFixed(2)} s`)
}

const OUT = new URL('../public/sfx/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })

const C2 = 65.41, G1 = 49, C5 = 523.25

// the cuts: a sheet of paper laid down, and a felted low note
save('paper', room(sweep(0.32, (t) => 2600 - 3200 * t, 0.9, (t) => hump(t, 0.03, 0.3)), 0.12, 0.5), 0.35)
for (const [name, hz] of [['low-c', C2], ['low-g', G1 * 2]] as const)
  save(name, room(mix(tone(1.3, hz, 1, 0.38, 0.006), tone(1.3, hz * 2, 0.35, 0.22, 0.006), tone(0.4, hz * 3, 0.12, 0.08, 0.004)), 0.18, 1.1), 0.6)

// a mouse button: down and up
const tick = (hz: number, amp: number) => mix(tone(0.05, hz, amp, 0.004, 0.0003), sweep(0.05, () => hz * 1.6, 1.2, (t) => amp * Math.exp(-t / 0.003)))
const late = (x: Mono, sec: number) => { const o = new Float64Array(x.length + Math.round(sec * SR)); o.set(x, Math.round(sec * SR)); return o }
save('click', room(mix(tick(1900, 1), late(tick(2500, 0.55), 0.083)), 0.06, 0.25), 0.55)
// three keys, so typing never machine-guns
;[1250, 1420, 1120].forEach((hz, i) => save(`key-${i + 1}`, room(mix(tick(hz, 0.8), tone(0.07, 190 + i * 14, 0.7, 0.014, 0.001)), 0.05, 0.2), 0.5))

// a number counting up: soft ticks that slow as it arrives
{
  const at = Array.from({ length: 11 }, (_, i) => 0.8 * (1 - (1 - i / 11) ** 0.25)).filter((t, i, a) => !i || t - a[i - 1] > 0.012)
  save('count', room(mix(...at.map((t, i) => late(tone(0.06, C5 * 2, 0.35 + 0.05 * i, 0.01, 0.0008), t))), 0.15, 0.5), 0.4)
}

// the camera going down into a room: air rushing up, and the floor arriving
save('dive', room(mix(sweep(1.15, (t) => 260 + 1500 * hump(t, 0.5, 1.15), 0.8, (t) => hump(t, 0.5, 1.12)), late(tone(0.7, C2, 1.3, 0.2, 0.02), 0.55)), 0.2, 0.9), 0.5)
// the answer starting: two small bells, a fifth apart
save('chime', room(mix(tone(1.2, C5 * 1.5, 0.6, 0.3), late(tone(1.2, C5 * 2, 0.6, 0.4), 0.09)), 0.35, 1.4), 0.4)
// two seconds rising to where the music opens
save('riser', room(mix(
  sweep(2, (t) => 300 * 14 ** (t / 2), 1.1, (t) => (t / 2) ** 2.4),
  make(2, (t) => 0.16 * (t / 2) ** 2 * (Math.sin(TAU * C5 * t) + Math.sin(TAU * C5 * 1.5 * t) + Math.sin(TAU * C5 * 1.003 * t))),
), 0.2, 0.7), 0.45)

// the pendulum: two hard balls meeting, wood and glass
save('strike', room(mix(tone(0.5, 1568, 0.8, 0.045, 0.0003), tone(0.5, 2637, 0.55, 0.03, 0.0003), tone(0.5, 4186, 0.3, 0.018, 0.0003), tone(0.3, 392, 0.6, 0.05, 0.001)), 0.3, 1.1), 0.7)
// ink spreading: a low wash that opens and sinks
save('ink', room(mix(sweep(2.1, (t) => 140 + 620 * hump(t, 0.7, 2.1), 0.7, (t) => hump(t, 0.6, 2.05)), make(2.1, (t) => 0.5 * Math.sin(TAU * (C2 + 10 * Math.exp(-t * 2)) * t) * hump(t, 0.5, 2.05))), 0.3, 1.5), 0.55)
// the site's bell, once, for the end card: a church bell's partials on C
save('bell', room(mix(...([[0.5, 0.5, 2.6], [1, 1, 1.9], [1.2, 0.45, 1.3], [1.5, 0.4, 1.1], [2, 0.6, 0.9], [2.67, 0.25, 0.5], [3.01, 0.2, 0.4], [4.1, 0.12, 0.22]] as const).map(([r, a, d]) => tone(4, C5 * r, a, d, 0.0015))), 0.35, 2.2), 0.6)
