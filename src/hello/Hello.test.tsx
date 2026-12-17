import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AGAIN, Hello, helloDelay } from './Hello'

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

describe('when the hello comes', () => {
  beforeEach(() => { localStorage.clear(); window.history.replaceState(null, '', '/') })
  const t0 = 1_800_000_000_000

  it('greets a new visitor shortly after the plan appears', () => {
    expect(helloDelay({ returning: false, reduced: false, now: t0 })).toBe(2500)
    expect(helloDelay({ returning: true, reduced: false, now: t0 })).toBe(1300)
  })

  it('keeps away across reloads for a day after a skip, then asks again', () => {
    localStorage.setItem('pf.hello', 'seen'); localStorage.setItem('pf.hello.at', String(t0))
    expect(helloDelay({ returning: false, reduced: false, now: t0 + 60_000 })).toBeNull()
    expect(helloDelay({ returning: false, reduced: false, now: t0 + AGAIN.seen + 1 })).toBe(2500)
  })

  it('keeps away for a month once answered', () => {
    localStorage.setItem('pf.hello', 'done'); localStorage.setItem('pf.hello.at', String(t0))
    expect(helloDelay({ returning: false, reduced: false, now: t0 + AGAIN.seen + 1 })).toBeNull()
    expect(helloDelay({ returning: false, reduced: false, now: t0 + AGAIN.done + 1 })).toBe(2500)
  })

  it("never in the owner's browser, unless forced with /?hello", () => {
    localStorage.setItem('pf.me', '1')
    expect(helloDelay({ returning: false, reduced: false, now: t0 })).toBeNull()
    window.history.replaceState(null, '', '/?hello')
    expect(helloDelay({ returning: false, reduced: false, now: t0 })).toBe(400)
  })
})
