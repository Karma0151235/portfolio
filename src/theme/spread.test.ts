import { spreadTheme, spreading } from './spread'
import { theme } from '@/ui/theme'

const html = document.documentElement
const motion = (reduced: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: reduced && q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }))
const clipCss = () => [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n')

/** a browser's view transition, enough to watch what the spread does with it */
function fakeVT() {
  const calls: { themeAtCapture: string | undefined; cssAtCapture: string; skipped: boolean }[] = []
  vi.stubGlobal('document', document)
  ;(document as unknown as Record<string, unknown>).startViewTransition = (cb: () => Promise<void> | void) => {
    const call = { themeAtCapture: html.dataset.theme, cssAtCapture: clipCss(), skipped: false }
    calls.push(call)
    let end!: () => void
    const finished = new Promise<void>((r) => { end = r })
    const updateCallbackDone = Promise.resolve().then(() => cb())
    // a fade is the browser's own cross-fade, which ends by itself; the ink is held open until the spread skips it
    void updateCallbackDone.then(() => { if (html.classList.contains('ink-fade')) setTimeout(end, 300) })
    return { ready: updateCallbackDone, updateCallbackDone, finished, skipTransition() { call.skipped = true; end() }, types: new Set() }
  }
  return calls
}

beforeEach(() => { html.dataset.theme = 'light'; motion(false); vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'clearTimeout', 'Date'] }) })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); Reflect.deleteProperty(document, 'startViewTransition'); html.className = ''; delete html.dataset.slide; localStorage.clear() })

describe('spreadTheme', () => {
  it('without view transitions, simply switches', async () => {
    await spreadTheme('dark', [10, 10])
    expect(theme.get()).toBe('dark')
  })
  it('hides the new look before the old page is captured, so nothing flips before the ink (no instant flash)', async () => {
    const calls = fakeVT()
    const done = spreadTheme('dark', [1395, 28])
    expect(calls).toHaveLength(1)
    expect(calls[0].themeAtCapture).toBe('light') // the old page is still light when the browser captures it
    expect(calls[0].cssAtCapture).toMatch(/::view-transition-new\(root\)\s*\{[^}]*clip-path:\s*path\('M0 0Z'\)/)
    await vi.advanceTimersByTimeAsync(2500)
    await done
    expect(theme.get()).toBe('dark')
    expect(html.classList.contains('ink')).toBe(false)
    expect(clipCss()).not.toMatch(/view-transition-new/)
  })
  it('grows the ink frame by frame through the clip', async () => {
    fakeVT()
    const done = spreadTheme('dark', [1395, 28])
    await vi.advanceTimersByTimeAsync(800)
    const mid = clipCss()
    expect(mid).toMatch(/clip-path:\s*path\('M[^']{40,}'\)/)
    await vi.advanceTimersByTimeAsync(2000); await done
  })
  it('ignores a second flip while the ink is still spreading', async () => {
    const calls = fakeVT()
    const first = spreadTheme('dark', [1395, 28])
    expect(spreading()).toBe(true)
    await spreadTheme('light', [1395, 28])
    expect(calls).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(2500); await first
    expect(theme.get()).toBe('dark')
    expect(spreading()).toBe(false)
  })
  it('waits for a page transition to finish before it starts', async () => {
    const calls = fakeVT()
    html.dataset.slide = 'out-next'
    const done = spreadTheme('dark', [1395, 28])
    await vi.advanceTimersByTimeAsync(300)
    expect(calls).toHaveLength(0)
    delete html.dataset.slide
    await vi.advanceTimersByTimeAsync(2500); await done
    expect(calls).toHaveLength(1)
    expect(theme.get()).toBe('dark')
  })
  it('under reduced motion: no ink, a short fade', async () => {
    motion(true)
    fakeVT()
    const done = spreadTheme('dark', [1395, 28])
    await vi.advanceTimersByTimeAsync(600); await done
    expect(theme.get()).toBe('dark')
    expect(clipCss()).not.toMatch(/path\('M[^0]/)
  })
})
