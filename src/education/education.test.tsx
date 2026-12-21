import { render, screen, within } from '@testing-library/react'
import { EducationPage } from './EducationPage'

describe('EducationPage', () => {
  it('is one entry with five numbered sections, in order', () => {
    render(<EducationPage />)
    const sections = screen.getAllByRole('region').filter((s) => s.hasAttribute('data-school'))
    expect(sections.map((s) => s.getAttribute('data-school'))).toEqual(['igcse', 'lancaster', 'stpauls', 'ecole42', 'um'])
    expect(sections.map((s) => within(s).getByText(/^[1-5]$/).textContent)).toEqual(['1', '2', '3', '4', '5'])
  })

  it('draws the Cambridge shield first, then Lancaster and Sunway side by side', () => {
    render(<EducationPage />)
    const [school, first] = screen.getAllByRole('region')
    expect(within(school).getByRole('img', { name: /Cambridge/ })).toBeInTheDocument()
    expect(within(first).getByRole('img', { name: 'Lancaster University' })).toBeInTheDocument()
    expect(within(first).getByRole('img', { name: 'Sunway University' })).toBeInTheDocument()
  })

  it('weaves the formation into St. Paul\'s', () => {
    render(<EducationPage />)
    expect(screen.getByRole('region', { name: /St. Paul/ }).textContent).toContain('Idris Jala')
  })
})
