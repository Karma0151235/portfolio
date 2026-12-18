class AC { state = 'suspended'; currentTime = 0; sampleRate = 8000; destination = {}
  resume() { return Promise.resolve() } createBufferSource() { return { connect() {}, start() {} } } createBuffer() { return {} } }

beforeEach(() => { vi.resetModules(); vi.stubGlobal('AudioContext', AC); localStorage.clear() })
afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })

describe('audioHeld: sound is on, but the browser has not let it play', () => {
  it('not while sound is off', async () => {
    const { audioHeld } = await import('./sound')
    expect(audioHeld()).toBe(false)
  })
  it('while sound is on and nothing has been let play yet', async () => {
    localStorage.setItem('pf.sound', '1')
    const { audioHeld } = await import('./sound')
    expect(audioHeld()).toBe(true)
  })
  it('while the browser holds the audio suspended, and not once it runs', async () => {
    localStorage.setItem('pf.sound', '1')
    const { audioHeld, audio } = await import('./sound')
    const ac = audio() as unknown as AC
    expect(audioHeld()).toBe(true)
    ac.state = 'running'
    expect(audioHeld()).toBe(false)
  })
})

describe('any tap or key wakes sound the browser has put to sleep', () => {
  it('a press anywhere on the page asks the browser to let held sound play', async () => {
    localStorage.setItem('pf.sound', '1')
    const { audio } = await import('./sound')
    const ac = audio() as unknown as AC & { resume: () => Promise<void> }
    const resume = vi.spyOn(ac, 'resume')
    ac.state = 'interrupted' // e.g. Safari, after the speakers changed or the tab sat idle
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(resume).toHaveBeenCalled()
  })
  it('leaves things alone while sound is off', async () => {
    const { audio } = await import('./sound')
    const ac = audio() as unknown as AC & { resume: () => Promise<void> }
    const resume = vi.spyOn(ac, 'resume')
    document.body.dispatchEvent(new Event('keydown', { bubbles: true }))
    expect(resume).not.toHaveBeenCalled()
  })
})
