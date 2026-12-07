import { render, screen } from '@testing-library/react'
import { Foundations } from './Foundations'

describe('Foundations', () => {
  it('lists the four strata, with the formation woven into St. Paul\'s', () => {
    render(<Foundations />)
    expect(screen.getAllByRole('article')).toHaveLength(4)
    expect(screen.getByRole('article', { name: /St. Paul/ }).textContent).toContain('Idris Jala')
  })
})
