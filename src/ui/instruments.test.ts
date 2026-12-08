import { INSTRUMENTS, hz, play, pluck } from './instruments'

/** a fake audio graph that remembers who is connected to whom, and fires `onended` when told */
class Param { value = 0; setValueAtTime() {} linearRampToValueAtTime() {} exponentialRampToValueAtTime() {} cancelScheduledValues() {} }
let nodes: FakeNode[] = []
let sources: FakeNode[] = []
class FakeNode {
  out = new Set<unknown>()
  gain = new Param(); frequency = new Param(); detune = new Param(); Q = new Param()
  type = ''; buffer: unknown = null; onended: (() => void) | null = null; stoppedAt = Infinity
  constructor() { nodes.push(this) }
  connect<T>(n: T) { this.out.add(n); return n }
  // as strict as a browser: disconnecting from something not connected throws
  disconnect(n?: unknown) { if (n === undefined) this.out.clear(); else if (!this.out.delete(n)) throw new Error('not connected') }
  start() { sources.push(this) }
  stop(at = 0) { this.stoppedAt = Math.min(this.stoppedAt, at) }
}
const ac = {
  sampleRate: 44100, currentTime: 0,
  createGain: () => new FakeNode(), createOscillator: () => new FakeNode(), createBiquadFilter: () => new FakeNode(),
  createBufferSource: () => new FakeNode(),
  createBuffer: (_c: number, len: number) => { const d = new Float32Array(len); return { getChannelData: () => d } },
} as unknown as AudioContext
const dest = { name: 'dest' } as unknown as AudioNode

beforeEach(() => { nodes = []; sources = [] })

describe('harp strings', () => {
  // the strongest repeat in the waveform, found by autocorrelation, is one period of the string
  const pitchOf = (y: Float32Array, sr: number, near: number) => {
    let best = 0, lagBest = 0
    for (let lag = Math.floor((sr / near) * 0.8); lag < (sr / near) * 1.25; lag++) {
      let s = 0
      for (let i = 2000; i < 12000; i++) s += y[i] * y[i + lag]
      if (s > best) { best = s; lagBest = lag }
    }
    return sr / lagBest
  }
  for (const midi of [45, 57, 69, 81]) it(`ring at their note (MIDI ${midi})`, () => {
    const b = pluck(ac, midi)
    const f = pitchOf(b.getChannelData(0), 44100, hz(midi))
    expect(Math.abs(1200 * Math.log2(f / hz(midi)))).toBeLessThan(15) // within 15 cents (an integer lag can't do better)
  })
  it('die away', () => {
    const y = pluck(ac, 60).getChannelData(0)
    const rms = (a: number, b: number) => Math.sqrt(y.slice(a, b).reduce((s, v) => s + v * v, 0) / (b - a))
    expect(rms(y.length - 4000, y.length)).toBeLessThan(rms(500, 4500) * 0.05)
  })
})

describe.each(INSTRUMENTS.map((i) => i.id))('%s', (id) => {
  // what would leak: a note still wired to the speakers, or the shared tape wobble still feeding a dead note.
  // A finished note's own nodes, wired only to each other, are freed by the browser.
  let wow: FakeNode
  beforeEach(() => { wow = new FakeNode() })
  const live = () => nodes.filter((n) => n.out.has(dest)).length + wow.out.size

  it('a scheduled note lets go of every connection once it has sounded', () => {
    play(id, ac, dest, { midi: 64, vel: 0.5, t: 0, len: 0.8 }, false, wow as unknown as AudioNode)
    expect(sources.length).toBeGreaterThan(0)
    expect(live()).toBeGreaterThan(0)
    sources.forEach((s) => s.onended?.())
    expect(live()).toBe(0)
  })

  it('a held key sounds until released, then stops and lets go', () => {
    const v = play(id, ac, dest, { midi: 60, vel: 0.5, t: 0, len: 0 }, true, wow as unknown as AudioNode)
    expect(sources.every((s) => s.stoppedAt > 5 || id === 'piano')).toBe(true) // held: nothing ends soon (the piano decays on its own)
    v.release(2)
    expect(sources.every((s) => s.stoppedAt <= 3)).toBe(true)
    sources.forEach((s) => s.onended?.())
    expect(live()).toBe(0)
  })
})
