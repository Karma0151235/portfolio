import { act, render } from '@testing-library/react'
import { Ambient } from './Ambient'
import { piano } from './piano'
import { existingAudio, sound } from './sound'

class FakeParam { value = 0; setValueAtTime() {} linearRampToValueAtTime() {} exponentialRampToValueAtTime() {} cancelScheduledValues() {} }
class FakeNode { gain = new FakeParam(); frequency = new FakeParam(); detune = new FakeParam(); Q = new FakeParam(); type = ''; buffer: unknown = null; loop = false
  onended = null; connect(n: unknown) { return n } disconnect() {} start() {} stop() {} }
let created = 0
class FakeAC extends EventTarget {
  currentTime = 0; sampleRate = 800; destination = {}; state = 'suspended'
  constructor() { super(); created++ }
  createGain() { return new FakeNode() } createDynamicsCompressor() { return Object.assign(new FakeNode(), { threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 } }) } createConvolver() { return new FakeNode() } createBiquadFilter() { return new FakeNode() }
  createOscillator() { return new FakeNode() } createBufferSource() { return new FakeNode() }
  createBuffer(_c: number, len: number) { return { getChannelData: () => new Float32Array(len) } }
  /** a browser that refuses to resume outside a gesture */
  blocked = false
  resume() { if (!this.blocked) { this.state = 'running'; this.dispatchEvent(new Event('statechange')) } return Promise.resolve() }
}

beforeEach(() => { vi.stubGlobal('AudioContext', FakeAC); created = 0; vi.useFakeTimers() })
afterEach(() => { piano.stop(); vi.useRealTimers(); vi.unstubAllGlobals(); localStorage.clear() })

describe('Ambient', () => {
  it('a returning visitor with sound on: nothing before a gesture, music after the first one', () => {
    localStorage.setItem('pf.sound', '1')
    render(<Ambient />)
    expect(existingAudio()).toBeNull()
    expect(created).toBe(0)
    expect(piano.playing()).toBe(false)
    act(() => { window.dispatchEvent(new Event('pointerdown')) })
    expect(existingAudio()?.state).toBe('running')
    expect(piano.playing()).toBe(true)
  })

  it('when the browser suspends audio later, the next gesture brings it back', () => {
    localStorage.setItem('pf.sound', '1')
    render(<Ambient />)
    act(() => { window.dispatchEvent(new Event('pointerdown')) })
    const ac = existingAudio() as unknown as FakeAC
    expect(ac.state).toBe('running')
    ac.blocked = true // e.g. Safari after an app switch: suspended, and no resuming without a gesture
    act(() => { ac.state = 'interrupted'; ac.dispatchEvent(new Event('statechange')) })
    expect(ac.state).toBe('interrupted')
    ac.blocked = false // the next gesture is allowed to resume
    act(() => { window.dispatchEvent(new Event('click')) })
    expect(ac.state).toBe('running')
  })

  it('turning sound on starts the music; turning it off stops it', () => {
    render(<Ambient />)
    act(() => { sound.set(true) })
    expect(piano.playing()).toBe(true)
    act(() => { sound.set(false) })
    expect(piano.playing()).toBe(false)
  })

  it('stays silent while sound is off, whatever the visitor clicks', () => {
    render(<Ambient />)
    act(() => { window.dispatchEvent(new Event('click')) })
    expect(piano.playing()).toBe(false)
  })
})
