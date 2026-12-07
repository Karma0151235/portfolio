import { fireEvent, render, screen } from '@testing-library/react'
import { ProductViewer } from './ProductViewer'
import { SystemDiagram } from './SystemDiagram'

describe('ProductViewer', () => {
  it('loads no iframe until asked, then loads the live site', () => {
    const { container } = render(<ProductViewer title="Terang" media={{ live: 'https://terang4u.vercel.app', repo: 'https://github.com/x/y' }} />)
    expect(container.querySelector('iframe')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /load the live site/i }))
    expect(container.querySelector('iframe')).toHaveAttribute('src', 'https://terang4u.vercel.app')
  })

  it('embeds the video through youtube-nocookie', () => {
    const { container } = render(<ProductViewer title="FinIntel" media={{ video: 'ABiwPSwpz3g' }} />)
    fireEvent.click(screen.getByRole('button', { name: /play the demo/i }))
    expect(container.querySelector('iframe')!.getAttribute('src')).toContain('youtube-nocookie.com/embed/ABiwPSwpz3g')
  })

  it('switches tabs and links the repo out', () => {
    render(<ProductViewer title="X" media={{ live: 'https://a.app', video: 'id1', repo: 'https://github.com/x/y' }} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Video' }))
    expect(screen.getByRole('tab', { name: 'Video' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('link', { name: /repo/i })).toHaveAttribute('href', 'https://github.com/x/y')
  })
})

describe('SystemDiagram', () => {
  it('draws one box per station', () => {
    const { container } = render(<SystemDiagram stations={['A', 'B', 'C']} />)
    expect(container.querySelectorAll('[data-station]')).toHaveLength(3)
  })
})
