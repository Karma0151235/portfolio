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
  it('syncIcon sets the icon for the theme at once', () => {
    syncIcon('dark')
    expect(decodeURIComponent(link().href)).toContain('#0C0E13')
  })
  it('inkIcon floods the icon with the new theme over the spread, frame by frame, and ends on the new icon', () => {
    syncIcon('light')
    inkIcon('dark', 1000)
    const seen = new Set<string>()
    for (let t = 0; t <= 1100; t += 50) { vi.advanceTimersByTime(50); seen.add(link().href) }
    expect(seen.size).toBeGreaterThan(4) // several frames in between, the ink circle growing
    expect([...seen].some((h) => decodeURIComponent(h).includes('clipPath'))).toBe(true)
    expect(decodeURIComponent(link().href)).toBe(decodeURIComponent('data:image/svg+xml,' + encodeURIComponent(iconSvg('dark'))))
  })
  it('a fresh icon link goes in last each time, so the browser reads it again (some ignore a changed href), and only one', () => {
    syncIcon('dark')
    const first = document.getElementById('theme-icon')
    syncIcon('light')
    const ours = document.querySelectorAll('#theme-icon')
    expect(ours).toHaveLength(1)
    expect(ours[0]).not.toBe(first)
    expect(document.head.lastElementChild).toBe(ours[0])
    expect(decodeURIComponent((ours[0] as HTMLLinkElement).href)).toContain('#FAFAF7')
  })
})
