import { fireEvent, render, screen } from '@testing-library/react'
import { Shelf } from './Shelf'

describe('Repository shelf', () => {
  it('has an essays shelf and a products shelf', () => {
    render(<Shelf />)
    expect(screen.getByRole('heading', { name: 'Essays' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Products' })).toBeInTheDocument()
  })
  it('loads the Scratch game only when asked', () => {
    const { container } = render(<Shelf />)
    expect(container.querySelector('iframe')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /play protect night city/i }))
    expect(container.querySelector('iframe')).toHaveAttribute('src', 'https://scratch.mit.edu/projects/1214415053/embed')
  })
})
