import { BAR, CHORDS, MELODY, composeBar, piano, type ComposerState } from './piano'
import { audio, sound } from './sound'

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

describe('composeBar', () => {
  it('keeps every note in its chord or the pentatonic scale, inside the bar, at most four melody notes a bar', () => {
    const state: ComposerState = { phrase: null, plays: 0 }, rand = seeded(7)
    for (let bar = 0; bar < 200; bar++) {
      const notes = composeBar(bar, state, rand)
      const chord = CHORDS[bar % CHORDS.length]
      expect(notes.filter((n) => n.melody).length).toBeLessThanOrEqual(4)
      for (const n of notes) {
        expect(n.melody ? MELODY.includes(n.midi) : chord.includes(n.midi)).toBe(true)
        expect(n.at).toBeGreaterThanOrEqual(0)
        expect(n.at).toBeLessThan(BAR)
      }
    }
  })

  it('brings a phrase back a few times, then moves on to new ones', () => {
    const state: ComposerState = { phrase: null, plays: 0 }, rand = seeded(3)
    const tunes = Array.from({ length: 96 }, (_, b) => composeBar(b, state, rand).filter((n) => n.melody).map((n) => n.midi).join()).filter(Boolean)
    const distinct = new Set(tunes)
    expect(distinct.size).toBeLessThan(tunes.length) // phrases recur
    expect(distinct.size).toBeGreaterThanOrEqual(5) // and change
  })

  it('leaves silences', () => {
    const state: ComposerState = { phrase: null, plays: 0 }, rand = seeded(11)
    const rests = Array.from({ length: 96 }, (_, b) => composeBar(b, state, rand)).filter((ns) => !ns.some((n) => n.melody)).length
    expect(rests).toBeGreaterThan(5)
  })
})

describe('piano', () => {
  class FakeParam { value = 0; setValueAtTime() {} linearRampToValueAtTime() {} exponentialRampToValueAtTime() {} cancelScheduledValues() {} }
  let starts: FakeNode[] = [], late = 0, links = new Set<unknown>()
  const ac = () => current!
  let current: FakeAC | null = null
  class FakeNode { gain = new FakeParam(); frequency = new FakeParam(); detune = new FakeParam(); Q = new FakeParam(); type = ''; buffer: unknown = null; loop = false
    onended: (() => void) | null = null
    connect(n: unknown) { if (n instanceof FakeParam) links.add(n); return n }
    disconnect(n?: unknown) { if (n) links.delete(n) }
    start(t = 0) { if (current && t < current.currentTime) late++; starts.push(this) } stop() {} }
  const ended = () => starts.forEach((n) => n.onended?.())
  const attached = () => [...links].length
  let oscillators = 0
  class FakeAC { currentTime = 0; sampleRate = 800; destination = {}
    createGain() { return new FakeNode() } createDynamicsCompressor() { return Object.assign(new FakeNode(), { threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 } }) } createConvolver() { return new FakeNode() } createBiquadFilter() { return new FakeNode() }
    createOscillator() { oscillators++; return new FakeNode() } createBufferSource() { return new FakeNode() }
    createBuffer(_c: number, len: number) { return { getChannelData: () => new Float32Array(len) } }
    resume() { return Promise.resolve() } }
  beforeEach(() => { vi.stubGlobal('AudioContext', FakeAC); oscillators = 0; starts = []; late = 0; links = new Set(); current = audio() as unknown as FakeAC; current.currentTime = 0; vi.useFakeTimers() })
  afterEach(() => { piano.stop(); vi.useRealTimers(); vi.unstubAllGlobals(); localStorage.clear() })

  it('plays on for an hour: every note booked ahead of the clock, every finished note let go', () => {
    sound.set(true)
    piano.start()
    for (let s = 0; s < 3600; s += 0.25) { ac().currentTime = s; vi.advanceTimersByTime(250) }
    expect(late).toBe(0)
    expect(starts.length).toBeGreaterThan(3600 / 8 * 4 * 8 * 0.9) // ~450 bars of chords, 8 oscillators a note
    ended()
    expect(attached()).toBe(0)
  })

  it('after a stall, picks up from now instead of cramming the missed notes in', () => {
    sound.set(true)
    piano.start()
    for (let s = 0; s < 30; s += 0.25) { ac().currentTime = s; vi.advanceTimersByTime(250) }
    ac().currentTime = 50 // the main thread froze for 20s
    vi.advanceTimersByTime(250)
    expect(late).toBe(0)
  })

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
