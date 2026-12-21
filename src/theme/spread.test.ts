import { spreadTheme, spreading, outside } from './spread'
import { theme } from '@/ui/theme'
import { inkLive } from './inkLive'

const html = document.documentElement
const motion = (reduced: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: reduced && q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }))

/** a stand-in for the browser's view transition: runs the update at once, and records the frames cut into the still */
function transitions() {
  const frames: string[] = [], log = { started: 0, skipped: 0, pseudo: '', held: [] as boolean[] }
  let end = () => {}
  const finished = new Promise<void>((r) => { end = r })
  ;(document as unknown as { startViewTransition: unknown }).startViewTransition = (update: () => void) => {
    log.started++; update()
    return { ready: Promise.resolve(), finished, updateCallbackDone: Promise.resolve(), skipTransition: () => { log.skipped++; end() } }
  }
  html.animate = ((k: Keyframe[], o: KeyframeAnimationOptions) => {
    log.pseudo = o.pseudoElement ?? ''; frames.push(String(k[0].clipPath)); log.held.push(k.length === 2 && k[0].clipPath === k[1].clipPath)
    return { effect: { setKeyframes: (k2: Keyframe[]) => { frames.push(String(k2[0].clipPath)); log.held.push(k2.length === 2 && k2[0].clipPath === k2[1].clipPath) } }, cancel() {} } as unknown as Animation
  }) as typeof html.animate
  return { frames, log }
}

beforeEach(() => { html.dataset.theme = 'light'; motion(false); vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'clearTimeout', 'Date'] }) })
afterEach(() => {
  vi.useRealTimers(); vi.unstubAllGlobals(); html.className = ''; localStorage.clear()
  delete (document as unknown as { startViewTransition?: unknown }).startViewTransition
})

describe('spreadTheme: the real new page from the first frame, under a still of the old one that the ink eats away', () => {
  it('the page itself switches at the click, so everything the ink uncovers is already its real new self', async () => {
    transitions()
    const done = spreadTheme('dark', [1395, 28])
    expect(theme.get()).toBe('dark')
    expect(spreading()).toBe(true)
    await vi.advanceTimersByTimeAsync(3000); await done
    expect(spreading()).toBe(false)
  })
  it('the still of the old page is cut by the ink frame by frame, and goes once the ink has covered the screen', async () => {
    const { frames, log } = transitions()
    const done = spreadTheme('dark', [1395, 28])
    await vi.advanceTimersByTimeAsync(0)
    expect(log.pseudo).toBe('::view-transition-old(root)')
    expect(html.classList.contains('inking')).toBe(true)
    expect(frames[0]).toBe(outside('', innerWidth, innerHeight)) // the whole old page, untouched, on the first frame
    await vi.advanceTimersByTimeAsync(800)
    expect(frames.length).toBeGreaterThan(10)
    expect(frames.at(-1)).toMatch(/^path\(evenodd, 'M0 0H\d+V\d+H0ZM[^']{40,}'\)$/) // the viewport less the ink
    expect(log.skipped).toBe(0)
    expect(log.held.every(Boolean)).toBe(true) // each shape holds outright: one keyframe alone would ease from no clip
    await vi.advanceTimersByTimeAsync(2000); await done
    expect(log.skipped).toBe(1)
    expect(html.classList.contains('inking')).toBe(false)
  })
  it('a second tap while the ink spreads does nothing', async () => {
    const { log } = transitions()
    const done = spreadTheme('dark', [1395, 28])
    await vi.advanceTimersByTimeAsync(300)
    await spreadTheme('light', [1395, 28])
    expect(log.started).toBe(1)
    expect(theme.get()).toBe('dark')
    await vi.advanceTimersByTimeAsync(3000); await done
  })
  it('under reduced motion, or without view transitions, it simply switches', async () => {
    await spreadTheme('dark', [10, 10]) // no view transitions in this browser
    expect(theme.get()).toBe('dark')
    const { log } = transitions(); motion(true)
    await spreadTheme('light', [10, 10])
    expect(theme.get()).toBe('light')
    expect(log.started).toBe(0)
  })
  it('the ink keeps one speed: time alone sets it, not where the page happens to be scrolled', async () => {
    const { log } = transitions()
    const done = spreadTheme('dark', [1395, 28])
    await vi.advanceTimersByTimeAsync(400)
    Object.defineProperty(window, 'scrollY', { value: 200, configurable: true })
    await vi.advanceTimersByTimeAsync(900)
    expect(log.skipped).toBe(0) // 1.3s in: still spreading
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
    await vi.advanceTimersByTimeAsync(1000); await done
    expect(log.skipped).toBe(1)
  })
  it('the visitor scrolling mid-ink: the scroll is held back and the ink finishes at once, so the still never sits out of line', async () => {
    const { log } = transitions()
    const done = spreadTheme('dark', [1395, 28])
    await vi.advanceTimersByTimeAsync(400)
    const wheel = new WheelEvent('wheel', { deltaY: 120, cancelable: true, bubbles: true })
    window.dispatchEvent(wheel)
    expect(wheel.defaultPrevented).toBe(true)
    await vi.advanceTimersByTimeAsync(300)
    expect(log.skipped).toBe(1) // finished well before the full 1.7s
    await done
    const after = new WheelEvent('wheel', { deltaY: 120, cancelable: true, bubbles: true })
    window.dispatchEvent(after)
    expect(after.defaultPrevented).toBe(false) // scrolling is free again
  })
  it('a browser that scrolls without telling us first (Safari during a transition): the moment the page moves, the ink ends', async () => {
    const { log } = transitions()
    const done = spreadTheme('dark', [1395, 28])
    await vi.advanceTimersByTimeAsync(400)
    Object.defineProperty(window, 'scrollY', { value: 120, configurable: true })
    window.dispatchEvent(new Event('scroll'))
    expect(log.skipped).toBe(1) // at once, not a frame later
    await vi.advanceTimersByTimeAsync(50); await done
    expect(spreading()).toBe(false)
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
  })
  it('what moves stays live: a label on a drawing keeps the old theme until the ink reaches it, then all hands back', async () => {
    transitions()
    document.body.innerHTML = '<div id="near" data-ink-live=""></div><div id="far" data-ink-live=""></div>'
    const R = (l: number, t: number) => () => ({ left: l, top: t, right: l + 40, bottom: t + 20, width: 40, height: 20, x: l, y: t, toJSON() {} })
    const near = document.getElementById('near')!, far = document.getElementById('far')!
    near.getBoundingClientRect = R(innerWidth - 60, 18); far.getBoundingClientRect = R(10, innerHeight - 30)
    const done = spreadTheme('dark', [innerWidth - 40, 28])
    expect(theme.get()).toBe('dark')
    expect([near.dataset.theme, far.dataset.theme]).toEqual(['light', 'light']) // still showing the page as it was
    await vi.advanceTimersByTimeAsync(600)
    expect(near.dataset.theme).toBe('dark') // the ink has reached it
    expect(far.dataset.theme).toBe('light')
    far.getBoundingClientRect = () => ({ left: innerWidth - 100, top: 0, right: innerWidth + 400, bottom: innerHeight + 400, width: 500, height: 2000, x: 0, y: 0, toJSON() {} })
    await vi.advanceTimersByTimeAsync(34)
    expect(far.dataset.theme).toBe('light') // grazed at a corner by the ink, its middle far off: still the old theme
    const L = inkLive()!
    expect([L.prev, L.next]).toEqual(['light', 'dark'])
    expect(L.reaches({ left: innerWidth - 60, top: 10, right: innerWidth - 20, bottom: 40 })).toBe(true)
    await vi.advanceTimersByTimeAsync(2500); await done
    expect(inkLive()).toBeNull()
    expect([near.dataset.theme, far.dataset.theme]).toEqual([undefined, undefined])
    document.body.innerHTML = ''
  })
  it('the tab icon ends on the new theme even when the browser skips the transition', async () => {
    document.head.innerHTML = '<link id="theme-icon" rel="icon" href="/icon-light.png">'
    ;(document as unknown as { startViewTransition: unknown }).startViewTransition = (update: () => void) => {
      update(); return { ready: Promise.reject(new Error('skipped')), finished: Promise.resolve(), updateCallbackDone: Promise.resolve(), skipTransition() {} }
    }
    await spreadTheme('dark', [10, 10])
    expect(spreading()).toBe(false)
    expect(document.querySelector<HTMLLinkElement>('#theme-icon')!.href).toMatch(/\/icon-dark\.png$/)
  })
  it('a spread that never finishes cannot lock the switch', async () => {
    ;(document as unknown as { startViewTransition: unknown }).startViewTransition = (update: () => void) => {
      update(); return { ready: new Promise(() => {}), finished: new Promise(() => {}), updateCallbackDone: Promise.resolve(), skipTransition() {} }
    }
    void spreadTheme('dark', [10, 10])
    expect(spreading()).toBe(true)
    await vi.advanceTimersByTimeAsync(6000)
    expect(spreading()).toBe(false)
  })
})
