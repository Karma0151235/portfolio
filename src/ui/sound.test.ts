import { sound, NOTE_THROTTLE_MS } from './sound'

class FakeNode { gain = { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }; frequency = { value: 0 }; type = ''; buffer: unknown = null
  connect(n: unknown) { return n } start() {} stop() {} }
let oscillators = 0
class FakeAC { currentTime = 0; sampleRate = 8000; destination = {}
  createGain() { return new FakeNode() } createDynamicsCompressor() { return Object.assign(new FakeNode(), { threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 } }) } createConvolver() { return new FakeNode() }
  createOscillator() { oscillators++; return new FakeNode() }
  createBuffer(_c: number, len: number) { return { getChannelData: () => new Float32Array(len) } }
  resume() { return Promise.resolve() } }

beforeEach(() => { vi.stubGlobal('AudioContext', FakeAC); oscillators = 0; vi.useFakeTimers(); vi.setSystemTime(10_000) })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); localStorage.clear() })

describe('sound.note', () => {
  it('is silent when sound is off', () => {
    sound.note(0, 'open')
    expect(oscillators).toBe(0)
  })

  it('plays at most one tone per throttle window', () => {
    sound.set(true)
    sound.note(0, 'open'); const one = oscillators
    expect(one).toBeGreaterThan(0)
    vi.setSystemTime(10_000 + NOTE_THROTTLE_MS - 20); sound.note(1, 'open')
    expect(oscillators).toBe(one)
    vi.setSystemTime(10_000 + NOTE_THROTTLE_MS + 20); sound.note(2, 'open')
    expect(oscillators).toBe(one * 2)
  })
})
