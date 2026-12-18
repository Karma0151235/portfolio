import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeToggle } from './ThemeToggle'

beforeEach(() => { vi.stubGlobal('matchMedia', (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })); vi.stubGlobal('CSS', { supports: () => false }) /* the ink's own tests cover the lens */ })
afterEach(() => { vi.unstubAllGlobals(); delete document.documentElement.dataset.theme; localStorage.clear() })

describe('ThemeToggle', () => {
  it('switches the site to dark and back, and says which it is', async () => {
    render(<ThemeToggle />)
    const sw = screen.getByRole('switch', { name: 'Dark mode' })
    expect(sw).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(sw)
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'))
    expect(sw).toHaveAttribute('aria-checked', 'true')
    await waitFor(() => expect(sw.dataset.going).toBeUndefined())
    await userEvent.click(sw)
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('light'))
  })
  it('slides the knob at once, and hands the ink the point where the knob comes to rest', async () => {
    const flips: [string, [number, number]][] = []
    render(<ThemeToggle onFlip={(t, at) => { flips.push([t, at]) }} />)
    const sw = screen.getByRole('switch', { name: 'Dark mode' })
    await userEvent.click(sw)
    expect(sw.dataset.going).toBe('dark') // the knob is on its way before anything else changes
    expect(document.documentElement.dataset.theme).toBeUndefined()
    await waitFor(() => expect(flips).toHaveLength(1))
    expect(flips[0][0]).toBe('dark')
    expect(flips[0][1][0]).toBe(22 + 0) // jsdom lays the knob out at 0,0 (20px wide would put the centre at 32)
  })
  it('a second tap while the knob is on its way does nothing', async () => {
    const flips: string[] = []
    render(<ThemeToggle onFlip={(t) => new Promise((r) => { flips.push(t); setTimeout(r, 300) })} />)
    const sw = screen.getByRole('switch', { name: 'Dark mode' })
    await userEvent.click(sw); await userEvent.click(sw)
    await waitFor(() => expect(flips).toHaveLength(1))
    await new Promise((r) => setTimeout(r, 400))
    expect(flips).toEqual(['dark'])
  })
})
