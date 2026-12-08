import { clicks, sound, NOTE_THROTTLE_MS } from './sound'

class FakeNode { gain = { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }; frequency = { value: 0 }; type = ''; buffer: unknown = null
  connect(n: unknown) { return n } start() {} stop() {} }
let oscillators = 0
const gains: number[] = []
class FakeAC { currentTime = 0; sampleRate = 8000; destination = {}
  createGain() { const g = new FakeNode(); gains.push(g as unknown as number); return g } createDynamicsCompressor() { return Object.assign(new FakeNode(), { threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 } }) } createConvolver() { return new FakeNode() }
  createOscillator() { oscillators++; return new FakeNode() }
  createBuffer(_c: number, len: number) { return { getChannelData: () => new Float32Array(len) } }
  resume() { return Promise.resolve() } }

beforeEach(() => { vi.stubGlobal('AudioContext', FakeAC); oscillators = 0; gains.length = 0; vi.useFakeTimers(); vi.setSystemTime(10_000) })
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

describe('click notes have their own level', () => {
  // the throttle remembers the last note across tests: step well past it every time
  let clock = 1_000_000
  const later = () => vi.setSystemTime((clock += 10_000))
  // the first gain a note makes is its output level
  const levelOfNextNote = (i: number) => {
    gains.length = 0
    later()
    sound.note(i, 'open')
    return (gains[0] as unknown as FakeNode | undefined)?.gain.value ?? 0
  }

  it('is quiet by default, and the slider scales it', () => {
    sound.set(true)
    expect(clicks.level()).toBe(0.3)
    const quiet = levelOfNextNote(0)
    clicks.set(0.9)
    const loud = levelOfNextNote(0)
    expect(loud / quiet).toBeCloseTo(3, 5)
  })

  it('at zero, clicks make no sound at all (the music is untouched)', () => {
    sound.set(true)
    clicks.set(0)
    oscillators = 0
    later()
    sound.note(0, 'open')
    expect(oscillators).toBe(0)
  })
})
