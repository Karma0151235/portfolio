import { sfx, fromBalance, levels, lid, musicOn, needle, sound, toBalance, NOTE_THROTTLE_MS } from './sound'

class FakeNode { gain = { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }; detune = { value: 0 }; frequency = { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }; Q = { value: 0 }; type = ''; buffer: unknown = null
  connect(n: unknown) { return n } start() {} stop() {} }
let oscillators = 0
const gains: number[] = []
class FakeAC { state = 'running'; currentTime = 0; sampleRate = 8000; destination = {}
  createGain() { const g = new FakeNode(); gains.push(g as unknown as number); return g } createDynamicsCompressor() { return Object.assign(new FakeNode(), { threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 } }) } createConvolver() { return new FakeNode() }
  createOscillator() { oscillators++; return new FakeNode() }
  createBiquadFilter() { return new FakeNode() }
  createBufferSource() { const n = new FakeNode(); n.start = () => { sources++ }; return n }
  createBuffer(_c: number, len: number) { return { getChannelData: () => new Float32Array(len) } }
  resume() { return Promise.resolve() } }
let sources = 0

beforeEach(() => { vi.stubGlobal('AudioContext', FakeAC); oscillators = 0; sources = 0; gains.length = 0; vi.useFakeTimers(); vi.setSystemTime(10_000) })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); localStorage.clear() })

describe('switching sound on', () => {
  it('answers at once with a soft note, so the visitor hears it worked', () => {
    sound.set(true)
    expect(oscillators).toBeGreaterThan(0)
  })
  it('starts a sound inside the tap itself, which is what unlocks audio on iPhones', () => {
    sfx.set(0)
    sound.set(true)
    expect(sources).toBeGreaterThan(0)
    expect(oscillators).toBe(0) // the sound-effects level is zero: no audible note, only the silent unlock
  })
  it('a quiet restore (the tour giving the sound back) makes no note', () => {
    sound.set(true, { quiet: true })
    expect(sound.enabled()).toBe(true)
    expect(oscillators).toBe(0)
  })
  it('switching off makes no sound', () => {
    sound.set(false)
    expect(oscillators).toBe(0)
  })
})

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

describe('the choir as the pointer comes onto a room', () => {
  it('needs the sound on and its level up, and a quick sweep does not pile up', () => {
    const sung = () => oscillators / 4
    sound.ooh(0); expect(sung()).toBe(0)
    sound.set(true); oscillators = 0
    sound.ooh(0); expect(sung()).toBe(1)
    vi.setSystemTime(10_020); sound.ooh(3); expect(sung()).toBe(1)
    vi.setSystemTime(10_090); sound.ooh(9); expect(sung()).toBe(2)
    sfx.set(0); vi.setSystemTime(10_400); sound.ooh(5); expect(sung()).toBe(2)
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
    expect(sfx.level()).toBe(0.3)
    const quiet = levelOfNextNote(0)
    sfx.set(0.9)
    const loud = levelOfNextNote(0)
    expect(loud / quiet).toBeCloseTo(3, 5)
  })

  it('keeps the stored click level as the sfx level', () => {
    localStorage.setItem('pf.clicks', '0.55')
    expect(levels.sfx()).toBe(0.55)
  })

  it('at zero, clicks make no sound at all (the music is untouched)', () => {
    sound.set(true)
    sfx.set(0)
    oscillators = 0
    later()
    sound.note(0, 'open')
    expect(oscillators).toBe(0)
  })
})

describe('the balance: music and click notes, set apart', () => {
  it('reaches every pair of levels: the pivot is the louder, the tilt their ratio', () => {
    for (const m of [0, 0.2, 0.5, 0.7, 1]) for (const c of [0, 0.15, 0.5, 1]) {
      const b = toBalance(m, c), back = fromBalance(b.master, b.tilt)
      expect(b.master).toBe(Math.max(m, c))
      expect(back.music).toBeCloseTo(m, 9)
      expect(back.sfx).toBeCloseTo(c, 9)
    }
    expect(toBalance(0.7, 0.7).tilt).toBeCloseTo(0, 9) // level beam: both equal
    expect(fromBalance(0.8, -1)).toEqual({ music: 0.8, sfx: 0 }) // tipped all the way: the high end is silent
  })

  it('the lid moves the music only, and closing it leaves the sound on', () => {
    sound.set(true)
    sfx.set(0.4)
    lid.set(0)
    expect(levels.music()).toBe(0)
    expect(levels.sfx()).toBe(0.4)
    expect(sound.enabled()).toBe(true)
    expect(musicOn()).toBe(false)
    lid.reopen()
    expect(levels.music()).toBeGreaterThan(0)
  })

  it('carries over a returning visitor\'s lid as their music level', () => {
    localStorage.setItem('pf.lid', '0.45')
    expect(levels.music()).toBe(0.45)
    levels.set({ music: 0.6 })
    expect(levels.music()).toBe(0.6)
  })

  it('lifting the needle stops the music and nothing else', () => {
    sound.set(true)
    expect(musicOn()).toBe(true)
    needle.set(false)
    expect(musicOn()).toBe(false)
    expect(sound.enabled()).toBe(true)
    lid.set(0.5) // lifting the lid is a wish to hear it
    expect(musicOn()).toBe(true)
  })
})
