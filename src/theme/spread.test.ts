import { spreadTheme, spreading, INK_FILTER } from './spread'
import { theme } from '@/ui/theme'

const html = document.documentElement
const motion = (reduced: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: reduced && q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }))
const veil = () => document.querySelector<HTMLElement>('.ink-veil')
const supports = (yes: boolean) => vi.stubGlobal('CSS', { supports: () => yes })

beforeEach(() => { html.dataset.theme = 'light'; motion(false); supports(true); vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'clearTimeout', 'Date'] }) })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); html.className = ''; veil()?.remove(); localStorage.clear() })

describe('spreadTheme: the ink is a live lens over the page, never a frozen picture', () => {
  it('the page keeps its theme until the ink has covered it; the ink recolours what is under it, and lets every click through', async () => {
    const done = spreadTheme('dark', [1395, 28])
    const v = veil()!
    expect(v).toBeTruthy()
    expect(theme.get()).toBe('light') // nothing flips at the click
    expect(v.style.getPropertyValue('--ink-filter')).toBe(INK_FILTER.dark)
    expect(v.style.clipPath).toMatch(/^path\(["']M ?0 0 ?Z["']\)$/) // hidden on its first frame
    await vi.advanceTimersByTimeAsync(800)
    expect(theme.get()).toBe('light')
    expect(v.style.clipPath).toMatch(/^path\(["']M[^"']{40,}["']\)$/) // grown frame by frame
    await vi.advanceTimersByTimeAsync(2000); await done
    expect(theme.get()).toBe('dark') // switched only as the ink covers the page, in the same frame the lens goes
    expect(veil()).toBeNull()
  })
  it('in Chrome the lens is an exact colour matrix (it can carry the blue cast of the dark paper, which the filter chain cannot)', async () => {
    vi.stubGlobal('navigator', { ...navigator, vendor: 'Google Inc.', userAgent: 'Mozilla/5.0 Chrome/140.0 Safari/537.36' })
    const done = spreadTheme('dark', [1395, 28])
    expect(veil()!.style.getPropertyValue('--ink-filter')).toBe('url(#ink-dark)')
    const m = document.querySelector('filter#ink-dark feColorMatrix')
    expect(m?.getAttribute('values')?.split(/\s+/)).toHaveLength(20)
    expect(document.querySelector('filter#ink-dark')?.getAttribute('color-interpolation-filters')).toBe('sRGB')
    await vi.advanceTimersByTimeAsync(2500); await done
  })
  it('going back to light uses the light lens', async () => {
    html.dataset.theme = 'dark'
    const done = spreadTheme('light', [1395, 28])
    expect(veil()!.style.getPropertyValue('--ink-filter')).toBe(INK_FILTER.light)
    await vi.advanceTimersByTimeAsync(2500); await done
    expect(theme.get()).toBe('light')
  })
  it('starts at once, even while a page is moving (no waiting, no frozen page)', async () => {
    html.dataset.slide = 'out-next'
    void spreadTheme('dark', [1395, 28])
    expect(veil()).toBeTruthy()
    await vi.advanceTimersByTimeAsync(2500)
    delete html.dataset.slide
  })
  it('ignores a second flip while the ink is still spreading', async () => {
    const first = spreadTheme('dark', [1395, 28])
    expect(spreading()).toBe(true)
    await spreadTheme('light', [1395, 28])
    expect(document.querySelectorAll('.ink-veil')).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(2500); await first
    expect(theme.get()).toBe('dark')
    expect(spreading()).toBe(false)
  })
  it('under reduced motion, or where the browser cannot filter what is behind an element, it simply switches', async () => {
    motion(true)
    await spreadTheme('dark', [1395, 28])
    expect(theme.get()).toBe('dark'); expect(veil()).toBeNull()
    motion(false); supports(false)
    await spreadTheme('light', [1395, 28])
    expect(theme.get()).toBe('light'); expect(veil()).toBeNull()
  })
})
