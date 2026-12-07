import { fireEvent, render, screen, within } from '@testing-library/react'
import { Shelf } from './Shelf'

describe('Repository shelf', () => {
  it('has an essays shelf and a products shelf', () => {
    render(<Shelf />)
    expect(screen.getByRole('heading', { name: 'Essays' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Products' })).toBeInTheDocument()
  })
  it('lists the two essays with their PDFs, and no placeholder copy', () => {
    render(<Shelf />)
    const essays = screen.getByRole('list', { name: 'Essays' })
    const links = within(essays).getAllByRole('link')
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/essays/christianity-and-science.pdf', '/essays/creation-ex-nihilo.pdf'])
    expect(within(essays).getByText(/incompatible with science/i)).toBeInTheDocument()
    expect(screen.queryByText(/forthcoming|chosen carefully/i)).toBeNull()
  })
  it('loads the Scratch game only when asked', () => {
    const { container } = render(<Shelf />)
    expect(container.querySelector('iframe')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /play protect night city/i }))
    expect(container.querySelector('iframe')).toHaveAttribute('src', 'https://scratch.mit.edu/projects/1214415053/embed')
  })
})
