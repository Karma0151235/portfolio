import { spreadTheme, spreading, INK_FILTER } from './spread'
import { theme } from '@/ui/theme'
import { inkLive } from './inkLive'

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
  it('a picture or a logo switches to the new theme the moment the ink touches it, and the lens stays off it', async () => {
    document.body.innerHTML = '<img id="near" alt=""><svg id="far" data-ink-piece=""></svg>'
    const near = document.getElementById('near')!, far = document.getElementById('far')!
    const place = (el: Element, l: number, t: number) => { el.getBoundingClientRect = () => ({ left: l, top: t, right: l + 40, bottom: t + 40, width: 40, height: 40, x: l, y: t, toJSON() {} }) }
    place(near, innerWidth - 60, 10); place(far, 10, innerHeight - 50)
    const done = spreadTheme('dark', [innerWidth - 40, 28])
    await vi.advanceTimersByTimeAsync(400)
    expect(near.dataset.theme).toBe('dark') // touched early: it shows its real dark self
    expect(far.dataset.theme).toBeUndefined() // not reached yet
    expect(html.classList.contains('inking')).toBe(true) // no colour eases across as a part switches
    await vi.advanceTimersByTimeAsync(2500); await done
    expect(near.dataset.theme).toBeUndefined(); expect(far.dataset.theme).toBeUndefined() // handed back to the page, which is dark now
    expect(html.classList.contains('inking')).toBe(false)
    document.body.innerHTML = ''
  })
  it('lets the drawings follow the ink while it spreads: which way it goes, and where it has reached', async () => {
    expect(inkLive()).toBeNull()
    const done = spreadTheme('dark', [innerWidth - 40, 28])
    await vi.advanceTimersByTimeAsync(300)
    const L = inkLive()!
    expect([L.prev, L.next]).toEqual(['light', 'dark'])
    expect(L.scene.length).toBe(L.grid.cols * L.grid.rows)
    expect(L.reaches({ left: innerWidth - 60, top: 10, right: innerWidth - 20, bottom: 40 })).toBe(true)
    expect(L.reaches({ left: 0, top: innerHeight - 20, right: 20, bottom: innerHeight })).toBe(false)
    await vi.advanceTimersByTimeAsync(2500); await done
    expect(inkLive()).toBeNull()
  })
  it('puts a second lens just beneath each 3D drawing, for the page that shows through it, and takes it away after', async () => {
    document.body.innerHTML = '<div id="host" data-ink-3d=""><canvas></canvas></div>'
    const host = document.getElementById('host')!, cv = host.querySelector('canvas')!
    host.getBoundingClientRect = () => ({ left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight, x: 0, y: 0, toJSON() {} })
    document.elementFromPoint = () => host
    const done = spreadTheme('dark', [innerWidth - 40, 28])
    await vi.advanceTimersByTimeAsync(600)
    const under = cv.previousElementSibling as HTMLElement
    expect(under?.classList.contains('ink-under')).toBe(true)
    expect(under.style.getPropertyValue('--ink-filter')).toBe(INK_FILTER.dark)
    expect(under.style.clipPath).toMatch(/^path\(["']M[^"']{20,}["']\)$/)
    expect(cv.style.position).toBe('relative') // painted after the lens beneath it
    await vi.advanceTimersByTimeAsync(2500); await done
    expect(document.querySelector('.ink-under')).toBeNull()
    expect(cv.style.position).toBe('')
    document.body.innerHTML = ''
  })
  it('a piece over a drawing stops taking the lens once it has switched', async () => {
    document.body.innerHTML = '<div id="host" data-ink-3d=""><canvas></canvas></div><div id="mark" data-ink-piece=""><svg id="glyph"></svg></div>'
    const host = document.getElementById('host')!, mark = document.getElementById('mark')!, glyph = document.getElementById('glyph')!
    const R = (l: number, t: number, r: number, b: number) => () => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t, x: l, y: t, toJSON() {} })
    host.getBoundingClientRect = R(0, 0, innerWidth, innerHeight)
    mark.getBoundingClientRect = glyph.getBoundingClientRect = R(innerWidth - 80, 10, innerWidth - 50, 40)
    document.elementFromPoint = (x: number, y: number) => (x > innerWidth - 80 && x < innerWidth - 50 && y < 40 ? glyph : host)
    const done = spreadTheme('dark', [innerWidth - 40, 28])
    await vi.advanceTimersByTimeAsync(500)
    expect(mark.dataset.theme).toBe('dark')
    const L = inkLive()!, p = Math.round(25 / L.grid.C) * L.grid.cols + Math.round((innerWidth - 65) / L.grid.C)
    expect(L.scene[p]).toBeGreaterThanOrEqual(128) // the drawing shows its new theme behind the switched mark
    await vi.advanceTimersByTimeAsync(2500); await done
    document.body.innerHTML = ''
  })
})
