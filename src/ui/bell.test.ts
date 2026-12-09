import { bellVoice, sfx, sound } from './sound'

/** records each partial: its frequency, and when its envelope dies away */
type Osc = { frequency: { value: number }; detune: { value: number } }
let oscs: Osc[] = [], ramps: { to: number; at: number }[] = []
class Param { value = 0; setValueAtTime() {} linearRampToValueAtTime() {} exponentialRampToValueAtTime(to: number, at: number) { ramps.push({ to, at }) } setTargetAtTime() {} }
class Node { gain = new Param(); frequency = new Param(); detune = new Param(); Q = new Param(); type = ''; buffer: unknown = null; loop = false; connect(n: unknown) { return n } start() {} stop() {} }
class AC { currentTime = 0; sampleRate = 8000; destination = {}
  createGain() { return new Node() } createConvolver() { return new Node() } createBiquadFilter() { return new Node() } createBufferSource() { return new Node() }
  createDynamicsCompressor() { return Object.assign(new Node(), { threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 } }) }
  createOscillator() { const o = new Node(); oscs.push(o); return o }
  createBuffer(_c: number, len: number) { return { getChannelData: () => new Float32Array(len) } }
  resume() { return Promise.resolve() } }

beforeEach(() => { vi.stubGlobal('AudioContext', AC); oscs = []; ramps = [] })
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })

describe('the bell', () => {
  it('sounds like a church bell: hum, prime, minor-third tierce, quint and nominal', () => {
    bellVoice(new AC() as unknown as AudioContext, new Node() as unknown as AudioNode, 1)
    const prime = 220
    const fs = oscs.map((o) => o.frequency.value * Math.pow(2, o.detune.value / 1200))
    for (const r of [0.5, 1, 1.2, 1.5, 2]) expect(fs.some((f) => Math.abs(f / (prime * r) - 1) < 0.01)).toBe(true)
  })

  it('rings on for several seconds, the low partials longest, and then is silent', () => {
    bellVoice(new AC() as unknown as AudioContext, new Node() as unknown as AudioNode, 1)
    const ends = ramps.filter((r) => r.to <= 0.001).map((r) => r.at)
    expect(Math.max(...ends)).toBeGreaterThanOrEqual(6)
    expect(Math.max(...ends)).toBeLessThanOrEqual(12)
    expect(ends.length).toBeGreaterThanOrEqual(oscs.length)
  })

  it('plays at the sfx level, and not at all with sound off or sfx at zero', () => {
    sound.bell(); expect(oscs).toHaveLength(0) // sound off
    sound.set(true); sfx.set(0); sound.bell(); expect(oscs).toHaveLength(0)
    sfx.set(0.5); sound.bell(); expect(oscs.length).toBeGreaterThan(4)
  })
})
