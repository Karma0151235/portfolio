import { fireEvent, render, screen } from '@testing-library/react'
import { hands } from '@/ui/hands'
import { piano } from '@/ui/piano'
import { MusicRoom } from './MusicRoom'

beforeEach(() => { localStorage.clear(); piano.setBand('piano'); hands.pick('piano') })
afterEach(() => vi.restoreAllMocks())

describe('Music Room', () => {
  it('hands the record to another instrument, and remembers it', () => {
    render(<MusicRoom />)
    fireEvent.click(screen.getByRole('button', { name: 'Harp plays the record' }))
    expect(piano.band()).toBe('harp')
    expect(localStorage.getItem('pf.band')).toBe('harp')
    expect(screen.getByRole('button', { name: 'Harp plays the record' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Piano plays the record' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText(/played on the harp/)).toBeInTheDocument()
  })

  it('plays the instrument in your hands from the computer keys, held until let go', () => {
    const down = vi.spyOn(hands, 'down').mockImplementation(() => {})
    const up = vi.spyOn(hands, 'up').mockImplementation(() => {})
    render(<MusicRoom />)
    fireEvent.click(screen.getByRole('button', { name: 'Choir in your hands' }))
    fireEvent.keyDown(window, { key: 'a' })
    fireEvent.keyDown(window, { key: 'a', repeat: true }) // a held key repeats; it must not restrike
    expect(down).toHaveBeenCalledTimes(1)
    expect(down).toHaveBeenCalledWith('choir', 60)
    fireEvent.keyUp(window, { key: 'a' })
    expect(up).toHaveBeenCalledWith(60)
    fireEvent.keyDown(window, { key: 'x' }) // an octave up
    fireEvent.keyDown(window, { key: 'k' })
    expect(down).toHaveBeenLastCalledWith('choir', 84)
  })

  it('plays from the on-screen keys too, and the octave buttons move them', () => {
    const down = vi.spyOn(hands, 'down').mockImplementation(() => {})
    vi.spyOn(hands, 'up').mockImplementation(() => {})
    render(<MusicRoom />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'E4' }))
    expect(down).toHaveBeenLastCalledWith('piano', 64)
    fireEvent.click(screen.getByRole('button', { name: 'Octave down' }))
    fireEvent.pointerDown(screen.getByRole('button', { name: 'G3' }))
    expect(down).toHaveBeenLastCalledWith('piano', 55)
  })

  it('ignores the keys while you type in a field', () => {
    const down = vi.spyOn(hands, 'down').mockImplementation(() => {})
    render(<><MusicRoom /><input aria-label="search" /></>)
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'search' }), { key: 'a' })
    expect(down).not.toHaveBeenCalled()
  })
})
