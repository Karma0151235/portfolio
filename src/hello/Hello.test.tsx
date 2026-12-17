import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Hello, helloDelay } from './Hello'
import { noteWander } from './wander'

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
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); window.history.replaceState(null, '', '/') })

  it('comes soon after a room, however the visitor came back', () => {
    expect(helloDelay({ returning: true, reduced: false })).toBe(1300)
    noteWander('/projects/aegis')
    expect(helloDelay({ returning: false, reduced: false })).toBe(800)
  })

  it('asks a visitor who stays on the plan after a while', () => {
    noteWander('/')
    expect(helloDelay({ returning: false, reduced: false, dwell: 45_000 })).toBe(45_000)
  })

  it('never comes twice, nor in the owner\'s browser', () => {
    localStorage.setItem('pf.hello', 'seen')
    expect(helloDelay({ returning: true, reduced: false })).toBeNull()
    localStorage.clear(); localStorage.setItem('pf.me', '1')
    expect(helloDelay({ returning: true, reduced: false })).toBeNull()
  })

  it('/?hello forces it', () => {
    localStorage.setItem('pf.me', '1')
    window.history.replaceState(null, '', '/?hello')
    expect(helloDelay({ returning: false, reduced: false })).toBe(400)
  })
})
