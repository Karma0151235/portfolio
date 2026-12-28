import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { sound } from '@/ui/sound'
import { act } from 'react'
import { TourLink, openTour } from './Tour'

const reduced = (on: boolean) => {
  window.matchMedia = ((q: string) => ({ matches: on && q.includes('reduce'), addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
}

describe('the tour', () => {
  beforeEach(() => { reduced(false); localStorage.clear() })

  it('loads nothing until it is asked for', () => {
    const { container } = render(<TourLink />)
    expect(screen.getByRole('button', { name: /watch the tour/i })).toBeInTheDocument()
    expect(container.ownerDocument.querySelector('video')).toBeNull()
  })

  it('opens a player for the film, which only downloads on play', async () => {
    render(<TourLink />)
    await userEvent.click(screen.getByRole('button', { name: /watch the tour/i }))
    const dialog = screen.getByRole('dialog', { name: 'The tour' })
    const video = dialog.querySelector('video')!
    expect(video).toHaveAttribute('src', '/tour/tour.mp4')
    expect(video).toHaveAttribute('poster', '/tour/poster.jpg')
    expect(video).toHaveAttribute('preload', 'none')
    await waitFor(() => expect(video).toHaveAttribute('controls'))
    // it plays once the player has finished growing, not on mount
    expect(video).not.toHaveAttribute('autoplay')
  })

  it('starts at 40% volume, before it can play', async () => {
    render(<TourLink />)
    await userEvent.click(screen.getByRole('button', { name: /watch the tour/i }))
    expect(screen.getByRole('dialog').querySelector('video')!.volume).toBe(0.4)
  })

  it('credits the music', async () => {
    render(<TourLink />)
    await userEvent.click(screen.getByRole('button', { name: /watch the tour/i }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Reunited')
  })

  it('closes on Escape and on Close, giving focus back to the link', async () => {
    render(<TourLink />)
    const open = screen.getByRole('button', { name: /watch the tour/i })
    await userEvent.click(open)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(open).toHaveFocus()
    await userEvent.click(open)
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(open).toHaveFocus()
  })

  it('does not start the film by itself under reduced motion', async () => {
    reduced(true)
    render(<TourLink />)
    await userEvent.click(screen.getByRole('button', { name: /watch the tour/i }))
    expect(screen.getByRole('dialog').querySelector('video')).not.toHaveAttribute('autoplay')
  })

  it("quiets the site's own sound while the film plays, and brings it back after", async () => {
    sound.set(true)
    render(<TourLink />)
    const open = screen.getByRole('button', { name: /watch the tour/i })
    await userEvent.click(open)
    expect(sound.enabled()).toBe(false)
    await userEvent.keyboard('{Escape}')
    expect(sound.enabled()).toBe(true)
    sound.set(false)
    await userEvent.click(open)
    await userEvent.keyboard('{Escape}')
    expect(sound.enabled()).toBe(false)
  })

  it('brings the sound back if the visitor leaves the page with the film still open', async () => {
    sound.set(true)
    const { unmount } = render(<TourLink />)
    await userEvent.click(screen.getByRole('button', { name: /watch the tour/i }))
    expect(sound.enabled()).toBe(false)
    const set = vi.spyOn(sound, 'set')
    unmount()
    expect(sound.enabled()).toBe(true)
    expect(set).toHaveBeenCalledWith(true, { quiet: true }) // giving the sound back is not the visitor switching it on: no note
    sound.set(false)
  })

  it('sends out rings until the tour has been opened once in this browser', async () => {
    const { unmount } = render(<TourLink />)
    const open = screen.getByRole('button', { name: /watch the tour/i })
    await waitFor(() => expect(open).toHaveAttribute('data-fresh'))
    await userEvent.click(open)
    expect(open).not.toHaveAttribute('data-fresh')
    await userEvent.keyboard('{Escape}')
    unmount()
    render(<TourLink />)
    expect(screen.getByRole('button', { name: /watch the tour/i })).not.toHaveAttribute('data-fresh')
  })

  it('opens when asked from elsewhere on the plan', async () => {
    render(<TourLink />)
    act(() => openTour())
    expect(screen.getByRole('dialog', { name: 'The tour' })).toBeInTheDocument()
  })
})
