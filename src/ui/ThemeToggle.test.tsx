import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeToggle } from './ThemeToggle'

afterEach(() => { delete document.documentElement.dataset.theme; localStorage.clear() })

describe('ThemeToggle', () => {
  it('switches the site to dark and back, and says which it is', async () => {
    render(<ThemeToggle />)
    const sw = screen.getByRole('switch', { name: 'Dark mode' })
    expect(sw).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(sw)
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(sw).toHaveAttribute('aria-checked', 'true')
    await userEvent.click(sw)
    expect(document.documentElement.dataset.theme).toBe('light')
  })
  it('hands the flip to whoever runs the ink, with where the knob comes to rest', async () => {
    const flips: [string, DOMRect][] = []
    render(<ThemeToggle onFlip={(t, knob) => flips.push([t, knob])} />)
    await userEvent.click(screen.getByRole('switch', { name: 'Dark mode' }))
    expect(flips).toHaveLength(1)
    expect(flips[0][0]).toBe('dark')
    expect(document.documentElement.dataset.theme).toBeUndefined() // the ink switches it, not the click
  })
})
