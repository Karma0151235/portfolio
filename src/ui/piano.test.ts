import { piano } from './piano'
import { HYMNS } from './hymns'
import { audio, sound } from './sound'


describe('piano', () => {
  class FakeParam { value = 0; setValueAtTime() {} linearRampToValueAtTime(v: number, t: number) { ramps.push([v, t]) } exponentialRampToValueAtTime() {} cancelScheduledValues() {} }
  let starts: FakeNode[] = [], late = 0, links = new Set<unknown>(), ramps: [number, number][] = []
  const ac = () => current!
  let current: FakeAC | null = null
  class FakeNode { gain = new FakeParam(); frequency = new FakeParam(); detune = new FakeParam(); Q = new FakeParam(); type = ''; buffer: unknown = null; loop = false
    onended: (() => void) | null = null
    connect(n: unknown) { if (n instanceof FakeParam) links.add(n); return n }
    disconnect(n?: unknown) { if (n) links.delete(n) }
    startAt = 0; stoppedAt = Infinity
    start(t = 0) { if (current && t < current.currentTime) late++; this.startAt = t; starts.push(this) } stop(t = 0) { this.stoppedAt = Math.min(this.stoppedAt, t) } }
  const ended = () => starts.forEach((n) => n.onended?.())
  const attached = () => [...links].length
  let oscillators = 0
  class FakeAC { currentTime = 0; sampleRate = 800; destination = {}
    createGain() { return new FakeNode() } createDynamicsCompressor() { return Object.assign(new FakeNode(), { threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 } }) } createConvolver() { return new FakeNode() } createBiquadFilter() { return new FakeNode() }
    createOscillator() { oscillators++; return new FakeNode() } createBufferSource() { return new FakeNode() }
    createBuffer(_c: number, len: number) { return { getChannelData: () => new Float32Array(len) } }
    resume() { return Promise.resolve() } }
  beforeEach(() => { vi.stubGlobal('AudioContext', FakeAC); oscillators = 0; starts = []; late = 0; links = new Set(); ramps = []; current = audio() as unknown as FakeAC; current.currentTime = 0; vi.useFakeTimers() })
  afterEach(() => { piano.stop(); vi.useRealTimers(); vi.unstubAllGlobals(); localStorage.clear() })

  it('is up to full level within about a second of starting, so turning sound on is heard straight away', () => {
    sound.set(true); ramps = []
    piano.start()
    const [level, at] = ramps[0] // the first ramp is the music's own fade-in
    expect(level).toBeGreaterThan(0)
    expect(at).toBeLessThanOrEqual(1.2)
  })

  it('plays on for an hour: every note booked ahead of the clock, every finished note let go', () => {
    sound.set(true)
    piano.start()
    for (let s = 0; s < 3600; s += 0.25) { ac().currentTime = s; vi.advanceTimersByTime(250) }
    expect(late).toBe(0)
    expect(starts.length).toBeGreaterThan(20_000) // an hour of hymns, verse after verse, 8 oscillators a note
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

  it('never falls silent between verses: the next verse is booked before the last note of this one', () => {
    sound.set(true)
    piano.start()
    let lastStart = 0, longestGap = 0
    for (let s = 0; s < 900; s += 0.25) {
      ac().currentTime = s
      const before = starts.length
      vi.advanceTimersByTime(250)
      if (starts.length > before) { longestGap = Math.max(longestGap, s - lastStart); lastStart = s }
    }
    expect(longestGap).toBeLessThan(12)
  })

  it('plays the record put on at once and keeps playing it, remembered for next time', () => {
    sound.set(true)
    piano.start()
    vi.advanceTimersByTime(250)
    const heard: string[] = []
    const off = piano.onHymn((h) => heard.push(h.id))
    piano.select(HYMNS[2].id)
    for (let s = 0; s < 1800; s += 0.25) { ac().currentTime = s; vi.advanceTimersByTime(250) }
    off()
    expect(heard).toEqual([HYMNS[2].id])
    expect(piano.hymn().id).toBe(HYMNS[2].id)
    expect(localStorage.getItem('pf.record')).toBe(HYMNS[2].id)
  })

  it('changing the record takes back the old one\'s booked notes, so the two never play over each other', () => {
    sound.set(true)
    piano.select(HYMNS[0].id)
    piano.start()
    for (let s = 0; s < 10; s += 0.25) { ac().currentTime = s; vi.advanceTimersByTime(250) }
    const old = starts.filter((n) => n.startAt > 10.05) // booked ahead of the clock, not yet sounding
    expect(old.length).toBeGreaterThan(0)
    piano.select(HYMNS[3].id)
    // silenced at once by the envelope, and every source stopped within the damper's release
    expect(old.every((n) => n.stoppedAt < 10.5)).toBe(true)
  })

  it('changing the instrument damps the old one and moves its booked notes to the new one, so the two never play over each other', () => {
    sound.set(true)
    piano.setBand('piano')
    piano.start()
    for (let s = 0; s < 10; s += 0.25) { ac().currentTime = s; vi.advanceTimersByTime(250) }
    const old = starts.filter((n) => n.startAt > 0 && n.stoppedAt > 10.5) // every note's sources (not the record's shared hiss and wobble)
    const ahead = starts.filter((n) => n.startAt > 10.05).length
    expect(ahead).toBeGreaterThan(0)
    const before = starts.length
    piano.setBand('organ')
    // every old source, ringing or booked, is stopped within the damper's release
    expect(old.filter((n) => n.stoppedAt > 10.6)).toHaveLength(0)
    // and the booked notes are rebooked on the organ at once, so the tune doesn't skip
    expect(starts.slice(before).filter((n) => n.startAt > 10.05).length).toBeGreaterThan(0)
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
