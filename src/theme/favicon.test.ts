import { iconSvg, inkIcon, syncIcon } from './favicon'

const link = () => document.querySelector<HTMLLinkElement>('link[rel~="icon"]')!
beforeEach(() => { document.head.innerHTML = '<link rel="icon" href="/icon.svg" type="image/svg+xml">'; vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('the tab icon follows the theme', () => {
  it('dark is the light icon inverted: dark tile, pale arch lines', () => {
    expect(iconSvg('light')).toContain('#FAFAF7')
    expect(iconSvg('dark')).toContain('#0C0E13')
    expect(iconSvg('dark')).toContain('#8EA6FF')
    expect(iconSvg('dark')).not.toContain('#1F3FBF')
  })
  it('syncIcon sets the icon for the theme at once, as a real file (Safari takes no drawn icon)', () => {
    syncIcon('dark')
    expect(link().href).toMatch(/\/icon-dark\.png$/)
  })
  it('in Safari, which ignores icon changes after load, the ink draws nothing into the icon', () => {
    const ua = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15')
    inkIcon('dark', 1000)
    for (let t = 0; t <= 1100; t += 50) { vi.advanceTimersByTime(50); expect(link().href.startsWith('data:')).toBe(false) }
    expect(link().href).toMatch(/\/icon-dark\.png$/)
    ua.mockRestore()
  })
  it('inkIcon floods the icon with the new theme over the spread, frame by frame, and ends on the new icon', () => {
    syncIcon('light')
    inkIcon('dark', 1000)
    const seen = new Set<string>()
    for (let t = 0; t <= 1100; t += 50) { vi.advanceTimersByTime(50); seen.add(link().href) }
    expect(seen.size).toBeGreaterThan(4) // several frames in between, the ink circle growing
    expect([...seen].some((h) => decodeURIComponent(h).includes('clipPath'))).toBe(true)
    expect(link().href).toMatch(/\/icon-dark\.png$/)
  })
  it('the page\'s own icon link is only pointed somewhere new, never removed; the ink\'s frames and its final icon go in as one fresh link', () => {
    document.head.innerHTML = '<link id="theme-icon" rel="icon" href="/icon-light.png">'
    const own = document.getElementById('theme-icon')
    inkIcon('dark', 1000)
    vi.advanceTimersByTime(300)
    expect(document.getElementById('theme-icon-live')).not.toBeNull()
    expect(document.head.lastElementChild!.id).toBe('theme-icon-live')
    vi.advanceTimersByTime(900)
    expect(document.getElementById('theme-icon')).toBe(own)
    expect((own as HTMLLinkElement).href).toMatch(/\/icon-dark\.png$/)
    // the ink ends on a fresh link to the final icon, last in the head, so Chrome drops the last drawn frame; still only one extra
    const live = document.querySelectorAll<HTMLLinkElement>('#theme-icon-live')
    expect(live).toHaveLength(1)
    expect(live[0].href).toMatch(/\/icon-dark\.png$/)
    expect(document.head.lastElementChild).toBe(live[0])
    expect(document.querySelectorAll('link[rel~="icon"]')).toHaveLength(2)
  })
})
