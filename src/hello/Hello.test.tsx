import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Hello } from './Hello'

describe('the hello', () => {
  beforeEach(() => {
    localStorage.clear()
    window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
    globalThis.ResizeObserver ??= class { observe() {} disconnect() {} unobserve() {} } as unknown as typeof ResizeObserver
  })

  it('skipped all the way through, ends on the thanks card, which offers the tour', async () => {
    const onClose = vi.fn(), onTour = vi.fn()
    render(<Hello reduced onClose={onClose} onTour={onTour} />)
    for (let i = 0; i < 3; i++) await userEvent.click(screen.getByRole('button', { name: 'skip' }))
    expect(screen.getByRole('heading', { name: /thanks/i })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /watch the 1-minute tour/i }))
    expect(onClose).toHaveBeenCalled()
    expect(onTour).toHaveBeenCalled()
  })

  it('can still go back to the plan from the thanks card', async () => {
    const onClose = vi.fn(), onTour = vi.fn()
    render(<Hello reduced onClose={onClose} onTour={onTour} />)
    for (let i = 0; i < 3; i++) await userEvent.click(screen.getByRole('button', { name: 'skip' }))
    await userEvent.click(screen.getByRole('button', { name: 'Back to the plan' }))
    expect(onClose).toHaveBeenCalled()
    expect(onTour).not.toHaveBeenCalled()
  })
})
