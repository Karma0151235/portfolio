import { BAR, CHORDS, MELODY, composeBar, piano } from './piano'
import { sound } from './sound'

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

describe('composeBar', () => {
  it('keeps every melody note in the pentatonic scale, inside the bar, at most three a bar', () => {
    const walk = { i: 4 }, rand = seeded(7)
    for (let bar = 0; bar < 200; bar++) {
      const notes = composeBar(bar, walk, rand)
      const chord = CHORDS[bar % CHORDS.length]
      const melody = notes.filter((n) => n.len === 3.6) // melody notes ring 3.6s; the chord voices are longer
      expect(melody.length).toBeLessThanOrEqual(3)
      for (const n of notes) {
        expect(chord.includes(n.midi) || MELODY.includes(n.midi)).toBe(true)
        expect(n.at).toBeGreaterThanOrEqual(0)
        expect(n.at).toBeLessThan(BAR)
      }
    }
  })

  it('wanders: different bars, different tunes', () => {
    const walk = { i: 4 }, rand = seeded(3)
    const tunes = new Set(Array.from({ length: 16 }, (_, b) => composeBar(b, walk, rand).map((n) => n.midi).join()))
    expect(tunes.size).toBeGreaterThan(8)
  })
})

describe('piano', () => {
  class FakeParam { value = 0; setValueAtTime() {} linearRampToValueAtTime() {} exponentialRampToValueAtTime() {} cancelScheduledValues() {} }
  class FakeNode { gain = new FakeParam(); frequency = new FakeParam(); detune = new FakeParam(); type = ''; buffer: unknown = null
    connect(n: unknown) { return n } disconnect() {} start() {} stop() {} }
  let oscillators = 0
  class FakeAC { currentTime = 0; sampleRate = 800; destination = {}
    createGain() { return new FakeNode() } createConvolver() { return new FakeNode() } createBiquadFilter() { return new FakeNode() }
    createOscillator() { oscillators++; return new FakeNode() }
    createBuffer(_c: number, len: number) { return { getChannelData: () => new Float32Array(len) } }
    resume() { return Promise.resolve() } }
  beforeEach(() => { vi.stubGlobal('AudioContext', FakeAC); oscillators = 0; vi.useFakeTimers() })
  afterEach(() => { piano.stop(); vi.useRealTimers(); vi.unstubAllGlobals(); localStorage.clear() })

  it('schedules notes on start and stops cleanly', () => {
    sound.set(true)
    piano.start()
    expect(piano.playing()).toBe(true)
    expect(oscillators).toBeGreaterThan(0)
    piano.start() // idempotent
    piano.stop()
    expect(piano.playing()).toBe(false)
  })
})
