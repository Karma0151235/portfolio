import { within, fireEvent, render, screen } from '@testing-library/react'
import { ProductViewer } from './ProductViewer'
import { Architecture } from './Architecture'
import { work } from '@/content'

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

  it('marks a private repository instead of linking visitors to a 404', () => {
    render(<ProductViewer title="Terang" media={{ live: 'https://terang4u.vercel.app', repo: 'https://github.com/x/y', repoPrivate: true }} />)
    expect(screen.getByText('Private repository')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /repo/i })).toBeNull()
  })

  it('marks Terang and Minto private, and links the rest', () => {
    const priv = work.filter((w) => w.media?.repoPrivate).map((w) => w.slug)
    expect(priv).toEqual(['terang', 'minto'])
  })

  it('switches tabs and links the repo out', () => {
    render(<ProductViewer title="X" media={{ live: 'https://a.app', video: 'id1', repo: 'https://github.com/x/y' }} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Video' }))
    expect(screen.getByRole('tab', { name: 'Video' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('link', { name: /repo/i })).toHaveAttribute('href', 'https://github.com/x/y')
  })
})

describe('Architecture', () => {
  it('draws the real system and keys every component with its technology', () => {
    const finintel = work.find((s) => s.slug === 'finintel')!
    render(<Architecture arch={finintel.architecture!} slug="finintel" />)
    const key = screen.getByRole('list', { name: /components/i })
    expect(within(key).getAllByRole('listitem')).toHaveLength(finintel.architecture!.nodes.length)
    expect(key.textContent).toContain('Milvus')
    expect(screen.getByText(/FinIntel, as built/i)).toBeInTheDocument()
  })
})
