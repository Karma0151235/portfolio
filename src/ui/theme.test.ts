import { THEME_BOOT, theme } from './theme'

const html = document.documentElement
const device = (dark: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: dark && q.includes('dark'), media: q, addEventListener() {}, removeEventListener() {} }))
const boot = () => new Function(THEME_BOOT)()

beforeEach(() => { delete html.dataset.theme; html.style.colorScheme = ''; device(false) })
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear() })

describe('theme', () => {
  it('set: marks the page, remembers the choice and tells listeners', () => {
    const heard: string[] = []
    const off = theme.subscribe((t) => heard.push(t))
    theme.set('dark')
    expect(html.dataset.theme).toBe('dark')
    expect(html.style.colorScheme).toBe('dark')
    expect(localStorage.getItem('pf.theme')).toBe('dark')
    expect(heard).toEqual(['dark'])
    expect(theme.get()).toBe('dark')
    off(); theme.set('light')
    expect(heard).toEqual(['dark'])
  })
  it('still switches for the visit when storage refuses (private browsing)', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota') })
    const heard: string[] = []
    theme.subscribe((t) => heard.push(t))
    theme.set('dark')
    expect(html.dataset.theme).toBe('dark')
    expect(heard).toEqual(['dark'])
  })
  it('reads light when nothing has been set', () => {
    expect(theme.get()).toBe('light')
  })
})

describe('the script that runs before the first paint', () => {
  it('uses the stored choice', () => {
    localStorage.setItem('pf.theme', 'dark'); boot()
    expect(html.dataset.theme).toBe('dark')
    expect(html.style.colorScheme).toBe('dark')
  })
  it('follows a dark device on a first visit', () => {
    device(true); boot()
    expect(html.dataset.theme).toBe('dark')
  })
  it('keeps a stored light choice on a dark device', () => {
    device(true); localStorage.setItem('pf.theme', 'light'); boot()
    expect(html.dataset.theme).toBe('light')
  })
  it('falls back to the device setting when storage cannot be read', () => {
    device(true)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied') })
    boot()
    expect(html.dataset.theme).toBe('dark')
  })
  it('ignores a stored value it does not know', () => {
    localStorage.setItem('pf.theme', 'blue'); boot()
    expect(html.dataset.theme).toBe('light')
  })
})
