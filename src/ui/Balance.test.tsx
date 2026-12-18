import { fireEvent, render, screen } from '@testing-library/react'

const unlock = vi.fn()
let held = false
vi.mock('./sound', async (orig) => ({ ...(await orig<typeof import('./sound')>()), unlockAudio: () => unlock(), audioHeld: () => held }))
const { Balance } = await import('./Balance')

beforeEach(() => { unlock.mockClear(); held = false; localStorage.clear() })

describe('the sound levels card', () => {
  it('asks the browser for sound the moment a handle is pressed: a press counts as permission to play, a drag does not', () => {
    render(<Balance />)
    fireEvent.pointerDown(screen.getByRole('slider', { name: /music/i }), { pointerId: 1 })
    expect(unlock).toHaveBeenCalled()
  })
  it('says so when sound is on but the browser is holding it back, and a tap there lets it play', () => {
    localStorage.setItem('pf.sound', '1'); held = true
    render(<Balance />)
    const b = screen.getByRole('button', { name: /holding the sound/i })
    fireEvent.click(b)
    expect(unlock).toHaveBeenCalled()
  })
  it('no such message while the sound plays', () => {
    localStorage.setItem('pf.sound', '1')
    render(<Balance />)
    expect(screen.queryByRole('button', { name: /holding the sound/i })).toBeNull()
  })
})
